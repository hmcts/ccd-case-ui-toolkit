import { MatDateFormats } from '@angular/material/core';

export const CUSTOM_MOMENT_FORMATS: MatDateFormats = {
  parse: {
    dateInput: 'DD-MM-YYYY HH:mm:ss'
  },
  display: {
    dateInput: 'DD-MM-YYYY HH:mm:ss',
    monthYearLabel: 'MMMM YYYY',
    dateA11yLabel: 'EEE/MMM/YYYY',
    monthYearA11yLabel: 'MMMM YYYY',
  },
};

// Factory function to provide custom moment formats for Angular Material date pickers
export const customMomentFormatsFactory = (): MatDateFormats => ({
  parse: { ...CUSTOM_MOMENT_FORMATS.parse },
  display: { ...CUSTOM_MOMENT_FORMATS.display }
});
