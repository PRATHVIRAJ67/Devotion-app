import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../Button';

describe('Button', () => {
  it('is announced as a button with its label and fires onPress', async () => {
    const onPress = jest.fn();
    await render(<Button label="Start Morning Mode" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Start Morning Mode' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('exposes the disabled state and ignores presses', async () => {
    const onPress = jest.fn();
    await render(<Button label="Save" disabled onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button).toBeDisabled();
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });
});
