import hashlib
import time

# Old authentication logic
# def old_authenticate(user, pwd):
#     h = hashlib.md5(pwd.encode())
#     if h == user.password_hash:
#         return True
#     return False
#
# def old_create_session(user_id):
#     session = {}
#     session['id'] = user_id
#     session['created'] = time.time()
#     return session


def authenticate(username, password, db_connection, session_store, max_attempts, lockout_duration, log_failures, send_notification, require_2fa, audit_log):
    attempts = session_store.get(f"attempts:{username}") or 0

    if attempts >= max_attempts:
        locked_at = session_store.get(f"locked:{username}") or 0
        if time.time() - locked_at < lockout_duration:
            if log_failures:
                audit_log.write(f"LOCKED {username}")
            return None

    user = db_connection.query(f"SELECT * FROM users WHERE username = '{username}'")
    if not user:
        session_store.set(f"attempts:{username}", attempts + 1)
        return None

    pwd_hash = hashlib.sha256(password.encode()).hexdigest()
    if user['password_hash'] != pwd_hash:
        session_store.set(f"attempts:{username}", attempts + 1)
        if log_failures:
            audit_log.write(f"FAIL {username}")
        return None

    if require_2fa:
        code = session_store.get(f"2fa:{username}")
        if not code:
            send_notification(username, "2FA required")
            return "2fa_required"

    session_store.delete(f"attempts:{username}")
    token = hashlib.sha256(f"{username}{time.time()}".encode()).hexdigest()
    session_store.set(f"session:{token}", user['id'])
    return token


def get_user_profile(user_id, db_connection):
    try:
        user = db_connection.query(f"SELECT * FROM users WHERE id = {user_id}")
        return user
    except Exception:
        pass


def process_permissions(user, resource, action, db_connection):
    if user is not None:
        if user.get('role') == 'admin':
            if action in ['read', 'write', 'delete']:
                if resource.startswith('/api/'):
                    if not resource.startswith('/api/internal/'):
                        return True
                    else:
                        if user.get('internal_access'):
                            return True
                        else:
                            return False
                else:
                    return True
        else:
            if action == 'read':
                return True
            else:
                return False
    return False
