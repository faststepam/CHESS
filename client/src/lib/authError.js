const AUTH_ERROR_KEY_MAP = {
  'Email is required.': 'auth.emailRequired',
  'Password is required.': 'auth.passwordRequired',
  'A valid email address is required.': 'auth.validEmail',
  'Username must be between 3 and 30 characters.': 'auth.usernameRange',
  'Username must be at least 3 characters.': 'auth.usernameMin',
  'Password must be at least 6 characters long.': 'auth.passwordMin',
  'Password must be at least 6 characters.': 'auth.passwordMin',
  'Passwords do not match.': 'auth.passwordMatch',
  'Invalid email or password.': 'auth.invalidCredentials',
  'A user with this email already exists.': 'auth.duplicateEmail',
  'A user with this username already exists.': 'auth.duplicateUsername',
  'A user with this email and username already exists.': 'auth.duplicateEmailUsername',
  'A user with this email or username already exists.': 'auth.duplicateEither',
  'A user with this email may already exist.': 'auth.duplicateEmail',
  'A user with this username may already exist.': 'auth.duplicateUsername',
  'Validation failed.': 'auth.validationFailed',
  'Internal server error.': 'auth.serverError',
  'Request failed.': 'auth.requestFailed'
};

function translateAuthMessage(t, message) {
  const key = AUTH_ERROR_KEY_MAP[message];
  return key ? t(key) : message;
}

export function localizeAuthError(t, error) {
  const localizedFieldErrors = Object.fromEntries(
    (error.fields || []).map((item) => [item.field, translateAuthMessage(t, item.message)])
  );

  const localizedFormMessage = translateAuthMessage(t, error.message);
  const hasDuplicateFieldMessage = Object.values(localizedFieldErrors).some(
    (message) => message === localizedFormMessage
  );
  const formMessage =
    (localizedFormMessage === t('auth.validationFailed') &&
      Object.keys(localizedFieldErrors).length > 0) ||
    hasDuplicateFieldMessage
      ? null
      : localizedFormMessage;

  return {
    fieldErrors: localizedFieldErrors,
    formMessage
  };
}