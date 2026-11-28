import argparse
import asyncio
import getpass

from pydantic import ValidationError

from app.database.session import async_session
from app.modules.auth.authorization.constants import UserRole
from app.modules.auth.sessions.password import hash_password
from app.modules.users.models import User
from app.modules.users.repository import UserRepository
from app.modules.users.schemas import AdminProvisionRequest


async def provision_admin(email: str, full_name: str, password: str) -> None:
    try:
        request = AdminProvisionRequest(
            email=email,
            full_name=full_name,
            password=password,
        )
    except ValidationError as exc:
        messages = "; ".join(str(error["msg"]) for error in exc.errors())
        raise SystemExit(f"Invalid admin details: {messages}") from exc

    async with async_session() as session:
        repository = UserRepository(session)
        if await repository.get_by_email(request.email) is not None:
            raise SystemExit("A user with this email already exists")
        user = User(
            email=request.email,
            full_name=request.full_name,
            password_hash=hash_password(request.password),
            role=UserRole.ADMIN,
            is_active=True,
        )
        await repository.add(user)
    print(f"Created ADMIN user: {request.email}")


def main() -> None:
    parser = argparse.ArgumentParser(prog="python -m app.modules.users.cli")
    subparsers = parser.add_subparsers(dest="command", required=True)
    create_admin = subparsers.add_parser("create-admin")
    create_admin.add_argument("--email", required=True)
    create_admin.add_argument("--full-name", required=True)
    args = parser.parse_args()

    password = getpass.getpass("Admin password: ")
    confirmation = getpass.getpass("Confirm password: ")
    if password != confirmation:
        raise SystemExit("Passwords do not match")

    asyncio.run(provision_admin(args.email, args.full_name, password))


if __name__ == "__main__":
    main()
