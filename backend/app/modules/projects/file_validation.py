from pathlib import Path

from fastapi import HTTPException, status

from app.modules.projects.constants import (
    ALLOWED_PROJECT_FILE_TYPES,
    INVALID_PROJECT_FILE_NAME_DETAIL,
    MAX_ORIGINAL_FILENAME_LENGTH,
    PROJECT_FILE_TOO_LARGE_DETAIL,
    TEXT_FILE_EXTENSIONS,
    UNSUPPORTED_PROJECT_FILE_TYPE_DETAIL,
)

RESERVED_FILENAMES = frozenset(
    {"con", "prn", "aux", "nul", *(f"com{i}" for i in range(1, 10)), *(f"lpt{i}" for i in range(1, 10))}
)


def _invalid_name_error() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=INVALID_PROJECT_FILE_NAME_DETAIL,
    )


def _unsupported_type_error() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
        detail=UNSUPPORTED_PROJECT_FILE_TYPE_DETAIL,
    )


def validate_original_filename(filename: str | None) -> str:
    if not filename or filename != Path(filename).name:
        raise _invalid_name_error()
    if (
        "\\" in filename
        or "/" in filename
        or "\x00" in filename
        or len(filename) > MAX_ORIGINAL_FILENAME_LENGTH
    ):
        raise _invalid_name_error()

    stem = Path(filename).stem.lower()
    if stem in RESERVED_FILENAMES:
        raise _invalid_name_error()
    return filename


def sniff_mime_type(content: bytes, extension: str) -> str | None:
    """Return a server-detected MIME type when magic bytes are available."""

    if extension == ".pdf":
        return "application/pdf" if content.startswith(b"%PDF-") else None
    if extension == ".png":
        return "image/png" if content.startswith(b"\x89PNG\r\n\x1a\n") else None
    if extension == ".jpg" or extension == ".jpeg":
        return "image/jpeg" if content.startswith(b"\xff\xd8\xff") else None
    if extension == ".gif":
        if content.startswith((b"GIF87a", b"GIF89a")):
            return "image/gif"
        return None
    if extension == ".webp":
        if content[:4] == b"RIFF" and content[8:12] == b"WEBP":
            return "image/webp"
        return None
    if extension in TEXT_FILE_EXTENSIONS:
        try:
            content.decode("utf-8")
        except UnicodeDecodeError:
            return None
        if b"\x00" in content:
            return None
        if extension == ".csv":
            return "text/csv"
        if extension == ".json":
            return "application/json"
        if extension == ".md":
            return "text/markdown"
        return "text/plain"
    return None


def validate_project_file(
    filename: str | None,
    declared_content_type: str | None,
    content: bytes,
    max_size_bytes: int,
) -> tuple[str, str]:
    """Validate an upload and return its normalized extension and MIME type."""

    safe_filename = validate_original_filename(filename)
    extension = Path(safe_filename).suffix.lower()
    if extension not in ALLOWED_PROJECT_FILE_TYPES:
        raise _unsupported_type_error()

    if len(content) > max_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=PROJECT_FILE_TOO_LARGE_DETAIL,
        )

    declared = (declared_content_type or "").split(";", 1)[0].strip().lower()
    allowed_types = ALLOWED_PROJECT_FILE_TYPES[extension]
    if declared not in allowed_types:
        raise _unsupported_type_error()

    detected = sniff_mime_type(content, extension)
    if detected is not None and detected not in allowed_types:
        raise _unsupported_type_error()
    if detected is None and extension not in TEXT_FILE_EXTENSIONS:
        raise _unsupported_type_error()

    canonical_type = detected or next(iter(allowed_types))
    return extension, canonical_type
