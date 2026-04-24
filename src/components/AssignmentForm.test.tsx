import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import AssignmentForm from './AssignmentForm';

describe('AssignmentForm', () => {
  const mockGeometry = { type: 'Polygon', coordinates: [] };
  const mockOnSubmit = vi.fn();
  const mockOnCancel = vi.fn();

  it('should render all form fields', () => {
    render(
      <AssignmentForm 
        onSubmit={mockOnSubmit} 
        onCancel={mockOnCancel} 
        initialGeometry={mockGeometry} 
      />
    );

    expect(screen.getByPlaceholderText('z.B. Baugrube West')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Firma / Person')).toBeInTheDocument();
  });

  it('should call onSubmit with form data when submitted', async () => {
    const user = userEvent.setup();
    mockOnSubmit.mockResolvedValue({ success: true });
    
    render(
      <AssignmentForm 
        onSubmit={mockOnSubmit} 
        onCancel={mockOnCancel} 
        initialGeometry={mockGeometry} 
      />
    );

    await user.type(screen.getByPlaceholderText('z.B. Baugrube West'), 'Test Area');
    await user.type(screen.getByPlaceholderText('Firma / Person'), 'Test Corp');
    
    await user.click(screen.getByRole('button', { name: /Speichern/i }));

    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith(expect.objectContaining({
        name: 'Test Area',
        responsible: 'Test Corp',
        geometry: mockGeometry
      }));
    });
  });

  it('should display error message on failure', async () => {
    const user = userEvent.setup();
    mockOnSubmit.mockResolvedValue({ success: false, message: 'Kollision erkannt' });
    
    render(
      <AssignmentForm 
        onSubmit={mockOnSubmit} 
        onCancel={mockOnCancel} 
        initialGeometry={mockGeometry} 
      />
    );

    await user.type(screen.getByPlaceholderText('z.B. Baugrube West'), 'Test Area');
    await user.type(screen.getByPlaceholderText('Firma / Person'), 'Test Corp');
    await user.click(screen.getByRole('button', { name: /Speichern/i }));

    expect(await screen.findByText('Kollision erkannt')).toBeInTheDocument();
  });

  it('should call onCancel when cancel button is clicked', async () => {
    const user = userEvent.setup();
    render(
      <AssignmentForm 
        onSubmit={mockOnSubmit} 
        onCancel={mockOnCancel} 
        initialGeometry={mockGeometry} 
      />
    );

    await user.click(screen.getByRole('button', { name: /Abbrechen/i }));
    expect(mockOnCancel).toHaveBeenCalled();
  });
});

