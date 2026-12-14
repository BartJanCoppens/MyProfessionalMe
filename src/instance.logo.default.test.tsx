// @vitest-environment jsdom
// The default instance has no logo: the sign-in screen keeps the brand mark exactly as before.
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { INSTANCE } from './instance';
import { SignInScreen } from './screens/SignIn';

afterEach(cleanup);

it('has logo null and the sign-in screen shows no image', () => {
  expect(INSTANCE.logo).toBeNull();
  const { container } = render(<SignInScreen />);
  expect(screen.queryByRole('img')).toBeNull();
  expect(container.querySelector('svg')).not.toBeNull();
  expect(screen.getByText(INSTANCE.appName)).toBeTruthy();
});
