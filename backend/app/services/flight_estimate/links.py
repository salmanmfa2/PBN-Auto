from datetime import date
from urllib.parse import quote_plus


def build_google_maps_url(
    from_lat: float,
    from_lon: float,
    to_lat: float,
    to_lon: float,
    travel_mode: str = "driving",
) -> str:
    """Build a direct Google Maps Directions URL between two coordinate pairs."""
    return (
        "https://www.google.com/maps/dir/?api=1"
        f"&origin={from_lat:.6f},{from_lon:.6f}"
        f"&destination={to_lat:.6f},{to_lon:.6f}"
        f"&travelmode={quote_plus(travel_mode)}"
    )


def build_google_flights_url(
    origin_iata: str,
    dest_iata: str,
    target_date: date,
) -> str:
    """Build a Google Flights one-way search URL for live fare verification."""
    query = (
        f"Flights from {origin_iata.upper()} to {dest_iata.upper()} "
        f"on {target_date.isoformat()} oneway"
    )
    return f"https://www.google.com/travel/flights?q={quote_plus(query)}&curr=IDR&hl=id"
