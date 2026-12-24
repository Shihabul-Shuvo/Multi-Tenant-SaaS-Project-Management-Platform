from django.contrib.auth.hashers import Argon2PasswordHasher


class LightArgon2PasswordHasher(Argon2PasswordHasher):
    """Argon2id with the minimum settings OWASP recommends.

    Django's default uses 100 MB per hash, so a few simultaneous sign-ins can
    exhaust a small server.
    """

    memory_cost = 19 * 1024
    time_cost = 2
    parallelism = 1
