from pathlib import Path
from typing import Protocol
from uuid import UUID, uuid4

from app.core.config import get_settings


class ProjectFileStorage(Protocol):
    """Storage abstraction for project file contents."""

    def save(self, project_id: UUID, extension: str, content: bytes) -> str:
        """Persist bytes and return an opaque storage key."""

    def read(self, storage_key: str) -> bytes:
        """Read bytes for a previously stored key."""

    def delete(self, storage_key: str) -> None:
        """Remove bytes for a previously stored key if present."""


class LocalProjectFileStorage:
    """Safe filesystem implementation intended for local development."""

    def __init__(self, root: str | Path) -> None:
        self._root = Path(root).resolve()

    def save(self, project_id: UUID, extension: str, content: bytes) -> str:
        directory = self._root / str(project_id)
        directory.mkdir(parents=True, exist_ok=True)
        storage_key = f"{project_id}/{uuid4().hex}{extension}"
        path = self._resolve(storage_key)
        path.write_bytes(content)
        return storage_key

    def read(self, storage_key: str) -> bytes:
        return self._resolve(storage_key).read_bytes()

    def delete(self, storage_key: str) -> None:
        try:
            self._resolve(storage_key).unlink()
        except FileNotFoundError:
            return

    def _resolve(self, storage_key: str) -> Path:
        candidate = Path(storage_key)
        if (
            not storage_key
            or candidate.is_absolute()
            or ".." in candidate.parts
            or len(candidate.parts) != 2
        ):
            raise ValueError("Invalid storage key")

        path = (self._root / candidate).resolve()
        if not path.is_relative_to(self._root):
            raise ValueError("Invalid storage key")
        return path


def get_project_file_storage() -> ProjectFileStorage:
    return LocalProjectFileStorage(get_settings().project_files_dir)
