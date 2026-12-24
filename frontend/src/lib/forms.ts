/** Reads a text field from a submitted form. */
export function textValue(form: FormData, name: string) {
  return String(form.get(name) ?? '').trim()
}

/** The API expects null, not an empty string, for a date that is not set. */
export function dateValue(form: FormData, name: string) {
  return textValue(form, name) || null
}
