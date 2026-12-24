from django.core.mail import send_mail


def send_text_email(*, subject: str, message: str, to: str) -> None:
    # Names may contain line breaks, which are not allowed in a subject.
    send_mail(
        subject=" ".join(subject.split()), message=message, from_email=None, recipient_list=[to]
    )
