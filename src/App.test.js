import { act, fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';
import { supabase } from './lib/supabase';

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  document.getElementById('initial-home-splash')?.remove();
  document.documentElement.classList.remove('homepage-preloading');
  window.history.replaceState({}, '', '/');
});

test('renders the public homepage and navigates to the virtual cards page', async () => {
  jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
  render(<App />);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(screen.getByRole('heading', { name: /welcome to metrotrust capital/i })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('link', { name: 'Personal' }));
  expect(screen.getByRole('heading', { name: /personal banking, made more straightforward/i })).toBeInTheDocument();
  fireEvent.click(within(screen.getByRole('main')).getByRole('link', { name: /virtual cards/i }));
  expect(screen.getByRole('heading', { name: /a digital card, ready when you are/i })).toBeInTheDocument();
  jest.restoreAllMocks();
});

test('keeps the first-frame homepage splash visible for three seconds', async () => {
  jest.useFakeTimers();
  window.history.replaceState({}, '', '/');
  document.documentElement.classList.add('homepage-preloading');
  const splash = document.createElement('div');
  splash.id = 'initial-home-splash';
  document.body.appendChild(splash);

  render(<App />);
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });

  expect(document.getElementById('initial-home-splash')).toBeInTheDocument();
  act(() => {
    jest.advanceTimersByTime(2999);
  });
  expect(document.getElementById('initial-home-splash')).toBeInTheDocument();

  act(() => {
    jest.advanceTimersByTime(1);
  });
  expect(document.getElementById('initial-home-splash')).not.toBeInTheDocument();
  expect(document.documentElement).not.toHaveClass('homepage-preloading');
});

test('opens the password form when the recovery redirect includes password-reset mode', async () => {
  jest.useFakeTimers();
  window.history.replaceState({}, '', '/?mode=password-reset');

  render(<App />);
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
  act(() => {
    jest.advanceTimersByTime(3000);
  });

  expect(screen.getByRole('heading', { name: 'Reset Password' })).toBeInTheDocument();
  expect(screen.getByPlaceholderText('New Password')).toBeInTheDocument();
});

test('signs out after password recovery and returns the user to login', async () => {
  jest.useFakeTimers();
  jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
  jest.spyOn(window, 'alert').mockImplementation(() => {});
  jest.spyOn(supabase.auth, 'getSession').mockResolvedValue({
    data: { session: null },
    error: null,
  });

  const updateUser = jest.spyOn(supabase.auth, 'updateUser').mockResolvedValue({
    data: { user: { email: 'customer@example.com' } },
    error: null,
  });
  const signOut = jest.spyOn(supabase.auth, 'signOut').mockResolvedValue({
    error: null,
  });

  window.history.replaceState({}, '', '/?mode=password-reset');
  render(<App />);
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
  act(() => {
    jest.advanceTimersByTime(3000);
  });

  fireEvent.change(screen.getByPlaceholderText('New Password'), {
    target: { value: 'NewPassword123!' },
  });
  fireEvent.change(screen.getByPlaceholderText('Confirm Password'), {
    target: { value: 'NewPassword123!' },
  });
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));
    await Promise.resolve();
    await Promise.resolve();
  });

  expect(updateUser).toHaveBeenCalledWith({ password: 'NewPassword123!' });
  expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
  expect(window.location.pathname).toBe('/login');
  expect(window.location.search).toBe('');
  expect(window.location.hash).toBe('');
  expect(screen.getByPlaceholderText('Email')).toHaveValue('customer@example.com');
  expect(screen.getByPlaceholderText('Password')).toBeInTheDocument();
});
