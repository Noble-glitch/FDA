function getLoginAccessError({ userRole, requestedRole, isActive, isEmailVerified }) {
  if (isActive === false) {
    return 'Account deactivated. Contact support.';
  }

  if (requestedRole && userRole && requestedRole !== userRole) {
    if (userRole === 'admin') {
      return 'Admin accounts can only sign in on the admin login page.';
    }

    return 'Student accounts can only sign in on the student login page.';
  }

  if (userRole !== 'admin' && isEmailVerified === false) {
    return 'Please verify your email before logging in.';
  }

  return null;
}

module.exports = { getLoginAccessError };
