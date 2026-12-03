// Lets the page header's Next button run a step's own validation/submit.
export interface StepHandle {
  submit: () => void;
}
