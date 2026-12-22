# path: core/templatetags/fa.py
"""Farsi helpers for templates."""
from django import template

register = template.Library()

FA_DIGITS = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")


@register.filter
def fa_digits(value):
    return str(value).translate(FA_DIGITS)


@register.filter
def fa_num(value):
    try:
        return f"{int(value):,}".translate(FA_DIGITS)
    except (TypeError, ValueError):
        return str(value).translate(FA_DIGITS)