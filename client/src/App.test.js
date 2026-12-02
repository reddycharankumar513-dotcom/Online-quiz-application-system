import { render, screen } from '@testing-library/react';
import App from './App';

test('renders QuizFlow login page', () => {
  render(<App />);
  const titleElement = screen.getByText(/QuizFlow/i);
  expect(titleElement).toBeInTheDocument();
});
