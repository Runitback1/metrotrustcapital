import { act, fireEvent, render, screen, within } from '@testing-library/react';
import App from './App';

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
