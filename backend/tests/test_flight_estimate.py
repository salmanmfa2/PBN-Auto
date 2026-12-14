import os
import unittest
from datetime import date, datetime, timedelta, timezone
from unittest.mock import patch

from sqlalchemy import create_engine, func, select
from sqlalchemy.orm import sessionmaker

from app.history_db import Base
from app.models.flight_estimate import (
    FlightApiMonthlyUsage,
    FlightEstimateHistory,
    FlightPriceCache,
    RefAirport,
)
from app.models.unit_standard import UnitStandard
from app.services import flight_estimate as flight_estimate_service
from app.services import unit_standard_service
from app.services.flight_estimate import airport_resolver, pricing_engine


class FlightEstimateServiceTests(unittest.TestCase):
    def setUp(self) -> None:
        self.engine = create_engine("sqlite:///:memory:", future=True)
        Base.metadata.create_all(
            self.engine,
            tables=[
                UnitStandard.__table__,
                RefAirport.__table__,
                FlightPriceCache.__table__,
                FlightApiMonthlyUsage.__table__,
                FlightEstimateHistory.__table__,
            ],
        )
        self.SessionLocal = sessionmaker(
            bind=self.engine,
            autoflush=False,
            autocommit=False,
        )
        self.db = self.SessionLocal()

    def tearDown(self) -> None:
        self.db.close()
        self.engine.dispose()

    def _find_unit_key(self, units: list[dict], unit_name: str) -> str:
        target = unit_name.casefold()
        match = next(u for u in units if u["unit_name"].casefold() == target)
        return match["unit_key"]

    def test_seed_airports_and_list_units_includes_kantor_pusat_and_217_vertical_units(self) -> None:
        units = flight_estimate_service.list_selectable_units(self.db)

        abk_count = self.db.scalar(select(func.count(UnitStandard.id)))
        self.assertEqual(abk_count, 217)
        self.assertEqual(len(units), 12 + 217)

        airports_count = self.db.scalar(select(func.count(RefAirport.iata_code)))
        self.assertGreaterEqual(airports_count, 65)

        kp = next(u for u in units if u["unit_key"] == "kp-1")
        self.assertEqual(kp["unit_name"], "Direktorat Jenderal Perbendaharaan")
        self.assertEqual(kp["nearest_airport_iata"], "CGK")

    def test_car_feeder_formula_exact_boundaries(self) -> None:
        self.assertEqual(pricing_engine.calculate_car_cost(0.0), 25_000)
        self.assertEqual(pricing_engine.calculate_car_cost(2.0), 25_000)
        self.assertEqual(pricing_engine.calculate_car_cost(2.1), 40_000)
        self.assertEqual(pricing_engine.calculate_car_cost(10.0), 145_000)

    def test_java_to_java_defaults_to_train_and_allows_compare_flight(self) -> None:
        units = flight_estimate_service.list_selectable_units(self.db)
        surabaya_key = self._find_unit_key(units, "KPPN Surabaya I (A1)")

        with patch.dict(os.environ, {"SERPAPI_API_KEY": ""}, clear=False):
            train_res = flight_estimate_service.calculate_route_estimate(
                self.db,
                {
                    "origin_unit_key": "kp-1",
                    "dest_unit_key": surabaya_key,
                    "trip_direction": "one_way",
                    "pax": 1,
                    "force_mode": "auto",
                },
            )
            self.assertEqual(train_res["mode"], "train")
            self.assertTrue(train_res["can_compare_flight"])
            self.assertEqual(len(train_res["legs"]), 1)
            self.assertEqual(train_res["legs"][0]["kind"], "train")
            self.assertEqual(train_res["legs"][0]["source"], "formula")
            self.assertIn("google.com/maps/dir", train_res["google_maps_url"])
            self.assertIn("google.com/travel/flights", train_res["google_flights_url"])

            flight_res = flight_estimate_service.calculate_route_estimate(
                self.db,
                {
                    "origin_unit_key": "kp-1",
                    "dest_unit_key": surabaya_key,
                    "trip_direction": "one_way",
                    "pax": 1,
                    "force_mode": "flight",
                },
            )
            self.assertEqual(flight_res["mode"], "flight")
            self.assertEqual(
                [leg["kind"] for leg in flight_res["legs"]],
                ["car_feeder", "flight", "car_feeder"],
            )
            self.assertEqual(flight_res["origin_airport"]["iata_code"], "CGK")
            self.assertEqual(flight_res["dest_airport"]["iata_code"], "SUB")

    def test_same_airport_uses_local_car_mode(self) -> None:
        units = flight_estimate_service.list_selectable_units(self.db)
        jkt1_key = self._find_unit_key(units, "KPPN Jakarta I (A1)")
        bekasi_key = self._find_unit_key(units, "KPPN Bekasi (A1)")

        result = flight_estimate_service.calculate_route_estimate(
            self.db,
            {
                "origin_unit_key": jkt1_key,
                "dest_unit_key": bekasi_key,
                "trip_direction": "one_way",
                "pax": 1,
            },
        )
        self.assertEqual(result["mode"], "car")
        self.assertFalse(result["can_compare_flight"])
        self.assertEqual(len(result["legs"]), 1)
        self.assertEqual(result["legs"][0]["kind"], "car_direct")
        self.assertEqual(result["totals"]["two_way_per_pax_idr"], result["totals"]["one_way_per_pax_idr"] * 2)

    def test_archipelagic_override_masohi_to_ambon_and_kutacane_to_kno(self) -> None:
        unit_standard_service.ensure_unit_locations_seeded(self.db)
        airports = airport_resolver.ensure_airports_seeded(self.db)
        units = flight_estimate_service.list_selectable_units(self.db)

        masohi = next(u for u in units if u["unit_name"] == "KPPN Mashohi (A1)")
        kutacane = next(u for u in units if u["unit_name"] == "KPPN Kutacane (A2)")
        self.assertEqual(masohi["nearest_airport_iata"], "AMQ")
        self.assertEqual(kutacane["nearest_airport_iata"], "KNO")

        ap_masohi, _, _, note_masohi = airport_resolver.resolve_unit_airport(
            masohi["unit_name"], masohi["latitude"], masohi["longitude"], airports
        )
        self.assertEqual(ap_masohi.iata_code, "AMQ")
        self.assertIsNotNone(note_masohi)

    def test_serpapi_on_demand_cache_uses_zero_credits_on_repeat_and_refreshes_on_sync(self) -> None:
        units = flight_estimate_service.list_selectable_units(self.db)
        makassar_key = self._find_unit_key(units, "KPPN Makassar I (A1)")
        target = date(2027, 1, 20)

        mock_quote = {
            "min_price_idr": 1_500_000,
            "median_price_idr": 1_850_000,
            "max_price_idr": 2_400_000,
            "cheapest_airline": "Citilink",
            "stops": 0,
            "duration_min": 145,
            "raw_summary_json": '{"option_count": 5}',
        }

        with (
            patch.dict(os.environ, {"SERPAPI_API_KEY": "test-key-123"}, clear=False),
            patch.object(
                pricing_engine,
                "fetch_serpapi_google_flights",
                return_value=(True, mock_quote),
            ) as mock_fetch,
        ):
            first = flight_estimate_service.calculate_route_estimate(
                self.db,
                {
                    "origin_unit_key": "kp-1",
                    "dest_unit_key": makassar_key,
                    "trip_direction": "one_way",
                    "pax": 1,
                    "target_date": target,
                    "force_refresh": False,
                },
            )
            self.assertEqual(mock_fetch.call_count, 1)
            self.assertEqual(first["quota"]["calls_used"], 1)
            self.assertEqual(first["legs"][1]["source"], "live")
            self.assertEqual(first["legs"][1]["cost_one_way_per_pax_idr"], 1_500_000)
            one_way_single = first["totals"]["one_way_per_pax_idr"]

            # 2nd call: same route & date, 2-way, 3 pax -> reads cache with 0 SerpApi credits
            second = flight_estimate_service.calculate_route_estimate(
                self.db,
                {
                    "origin_unit_key": "kp-1",
                    "dest_unit_key": makassar_key,
                    "trip_direction": "two_way",
                    "pax": 3,
                    "target_date": target,
                    "force_refresh": False,
                },
            )
            self.assertEqual(mock_fetch.call_count, 1)
            self.assertEqual(second["quota"]["calls_used"], 1)
            self.assertEqual(second["legs"][1]["source"], "cache")
            self.assertEqual(second["totals"]["grand_total_idr"], one_way_single * 2 * 3)

            # 3rd call: explicit Sync / Refresh -> calls SerpApi again
            third = flight_estimate_service.calculate_route_estimate(
                self.db,
                {
                    "origin_unit_key": "kp-1",
                    "dest_unit_key": makassar_key,
                    "trip_direction": "one_way",
                    "pax": 1,
                    "target_date": target,
                    "force_refresh": True,
                },
            )
            self.assertEqual(mock_fetch.call_count, 2)
            self.assertEqual(third["quota"]["calls_used"], 2)
            self.assertEqual(third["legs"][1]["source"], "live")

    def test_fallback_when_api_key_missing_or_quota_exhausted(self) -> None:
        units = flight_estimate_service.list_selectable_units(self.db)
        makassar_key = self._find_unit_key(units, "KPPN Makassar I (A1)")
        target = date(2027, 2, 10)

        with patch.dict(os.environ, {"SERPAPI_API_KEY": ""}, clear=False):
            no_key_res = flight_estimate_service.calculate_route_estimate(
                self.db,
                {
                    "origin_unit_key": "kp-1",
                    "dest_unit_key": makassar_key,
                    "trip_direction": "one_way",
                    "pax": 1,
                    "target_date": target,
                },
            )
            self.assertEqual(no_key_res["legs"][1]["source"], "fallback")
            self.assertGreater(no_key_res["totals"]["grand_total_idr"], 0)
            self.assertFalse(no_key_res["quota"]["api_configured"])
            self.assertIn("google.com/travel/flights", no_key_res["google_flights_url"])
            self.assertIn("google.com/maps/dir", no_key_res["google_maps_url"])

        # Exhaust monthly quota explicitly and verify fallback triggers without API call
        ym = datetime.now(timezone.utc).strftime("%Y-%m")
        self.db.add(FlightApiMonthlyUsage(year_month=ym, calls_used=250))
        self.db.commit()

        with (
            patch.dict(os.environ, {"SERPAPI_API_KEY": "test-key-123"}, clear=False),
            patch.object(pricing_engine, "fetch_serpapi_google_flights") as mock_fetch,
        ):
            exhausted_res = flight_estimate_service.calculate_route_estimate(
                self.db,
                {
                    "origin_unit_key": "kp-1",
                    "dest_unit_key": makassar_key,
                    "trip_direction": "one_way",
                    "pax": 1,
                    "target_date": date(2027, 2, 17),
                },
            )
            self.assertEqual(mock_fetch.call_count, 0)
            self.assertEqual(exhausted_res["legs"][1]["source"], "fallback")
            self.assertEqual(exhausted_res["quota"]["calls_remaining"], 0)

    def test_stale_cache_over_7_days_never_auto_burns_quota_and_cache_is_viewable(self) -> None:
        units = flight_estimate_service.list_selectable_units(self.db)
        makassar_key = self._find_unit_key(units, "KPPN Makassar I (A1)")
        old_fetched = datetime.now(timezone.utc) - timedelta(days=20)
        old_expires = datetime.now(timezone.utc) - timedelta(days=6)

        self.db.add(
            FlightPriceCache(
                origin_iata="CGK",
                dest_iata="UPG",
                target_date=date(2027, 1, 6),
                provider="serpapi",
                min_price_idr=1_400_000,
                median_price_idr=1_700_000,
                max_price_idr=2_100_000,
                cheapest_airline="Batik Air",
                stops=0,
                duration_min=140,
                fetched_at=old_fetched,
                expires_at=old_expires,
            )
        )
        self.db.commit()

        with (
            patch.dict(os.environ, {"SERPAPI_API_KEY": "test-key-123"}, clear=False),
            patch.object(pricing_engine, "fetch_serpapi_google_flights") as mock_fetch,
        ):
            # Even with a different planning date and expired TTL (>14d), cache is reused with 0 API calls
            res = flight_estimate_service.calculate_route_estimate(
                self.db,
                {
                    "origin_unit_key": "kp-1",
                    "dest_unit_key": makassar_key,
                    "trip_direction": "one_way",
                    "pax": 1,
                    "target_date": date(2027, 1, 13),
                    "force_refresh": False,
                },
            )
            self.assertEqual(mock_fetch.call_count, 0)
            flight_leg = res["legs"][1]
            self.assertEqual(flight_leg["source"], "cache")
            self.assertGreater(flight_leg["cache_age_days"], 7)
            self.assertTrue(flight_leg["is_stale"])

            cache_list = flight_estimate_service.list_cached_routes(self.db)
            self.assertEqual(cache_list["total_items"], 1)
            self.assertEqual(cache_list["stale_count"], 1)
            self.assertTrue(cache_list["items"][0]["is_stale"])

    def test_session_history_save_list_and_delete(self) -> None:
        units = flight_estimate_service.list_selectable_units(self.db)
        makassar_key = self._find_unit_key(units, "KPPN Makassar I (A1)")

        with patch.dict(os.environ, {"SERPAPI_API_KEY": ""}, clear=False):
            res = flight_estimate_service.calculate_route_estimate(
                self.db,
                {
                    "origin_unit_key": "kp-1",
                    "dest_unit_key": makassar_key,
                    "trip_direction": "two_way",
                    "pax": 2,
                    "target_date": date(2027, 3, 3),
                },
            )
        saved = flight_estimate_service.save_estimate_history(self.db, "tester", res)
        self.assertEqual(saved["origin_iata"], "CGK")
        self.assertEqual(saved["dest_iata"], "UPG")
        self.assertEqual(saved["snapshot"]["totals"]["grand_total_idr"], res["totals"]["grand_total_idr"])

        listed = flight_estimate_service.list_estimate_history(self.db, "tester")
        self.assertEqual(listed["total_items"], 1)
        self.assertEqual(listed["items"][0]["id"], saved["id"])

        flight_estimate_service.delete_estimate_history_item(self.db, "tester", saved["id"])
        after = flight_estimate_service.list_estimate_history(self.db, "tester")
        self.assertEqual(after["total_items"], 0)

    def test_custom_land_formula_and_sbm_max_cap(self) -> None:
        units = flight_estimate_service.list_selectable_units(self.db)
        jkt1_key = self._find_unit_key(units, "KPPN Jakarta I (A1)")
        bekasi_key = self._find_unit_key(units, "KPPN Bekasi (A1)")
        surabaya_key = self._find_unit_key(units, "KPPN Surabaya I (A1)")

        car_res = flight_estimate_service.calculate_route_estimate(
            self.db,
            {
                "origin_unit_key": jkt1_key,
                "dest_unit_key": bekasi_key,
                "trip_direction": "one_way",
                "pax": 1,
                "land_formula": {
                    "car_base_km": 3.0,
                    "car_base_idr": 50_000,
                    "car_extra_per_km_idr": 20_000,
                    "car_max_idr": 150_000,
                },
            },
        )
        self.assertEqual(car_res["mode"], "car")
        self.assertEqual(car_res["totals"]["one_way_per_pax_idr"], 150_000)
        self.assertIn("Plafon SBM", car_res["legs"][0]["notes"])

        train_res = flight_estimate_service.calculate_route_estimate(
            self.db,
            {
                "origin_unit_key": "kp-1",
                "dest_unit_key": surabaya_key,
                "trip_direction": "one_way",
                "pax": 1,
                "land_formula": {
                    "train_base_idr": 100_000,
                    "train_exec_per_km_idr": 1_500,
                    "train_max_idr": 650_000,
                },
            },
        )
        self.assertEqual(train_res["mode"], "train")
        self.assertEqual(train_res["totals"]["one_way_per_pax_idr"], 650_000)
        self.assertIn("Plafon SBM", train_res["legs"][0]["notes"])
