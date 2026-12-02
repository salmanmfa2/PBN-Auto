import os
from hashlib import sha256
from base64 import urlsafe_b64encode

from cryptography.fernet import Fernet, InvalidToken


FERNET_PREFIX = "fernet:v1:"


def _get_fernet() -> Fernet:
    explicit_key = os.getenv("MPK_DOCUMENT_ENCRYPTION_KEY", "").strip()
    if explicit_key:
        key_material = explicit_key.encode("utf-8")
    else:
        database_material = (
            os.getenv("CLEANING_DB_URL", "").strip()
            or os.getenv("MYSQL_DATABASE", "").strip()
            or "pbn-mpk-document-encryption"
        )
        key_material = f"pbn-mpk:{database_material}".encode("utf-8")
    key = urlsafe_b64encode(sha256(key_material).digest())
    return Fernet(key)


def encrypt_document_url(document_url: str) -> str:
    token = _get_fernet().encrypt(document_url.strip().encode("utf-8"))
    return FERNET_PREFIX + token.decode("ascii")


def decrypt_document_url(document_url: str) -> str:
    if not document_url.startswith(FERNET_PREFIX):
        raise ValueError("Encrypted MPK document data is invalid.")
    token = document_url[len(FERNET_PREFIX):].encode("ascii")
    try:
        return _get_fernet().decrypt(token).decode("utf-8")
    except (InvalidToken, UnicodeDecodeError) as exc:
        raise ValueError("Encrypted MPK document data could not be decrypted.") from exc
