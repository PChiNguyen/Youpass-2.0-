from db.models.user import User


def test_user_creation(mock_user: User) -> None:
    """
    Verifies that the mock_user fixture creates a user with default student role.
    """
    assert mock_user.id is not None
    assert mock_user.email == "test_mvp@example.com"
    assert mock_user.role == "student"
    assert mock_user.target_overall == 7.0
