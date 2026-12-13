import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Modal, ModalContent, ModalDescription, ModalFooter, ModalHeader, ModalTitle } from "@/components/ui/Modal";
import { PasswordInput } from "@/components/ui/PasswordInput";

interface DisableTwoFactorModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (password: string) => void;
  confirming: boolean;
  error?: string;
}

/** Turning 2FA off weakens the account, so it asks for the password. */
export function DisableTwoFactorModal({ open, onOpenChange, onConfirm, confirming, error }: DisableTwoFactorModalProps) {
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (!open) setPassword("");
  }, [open]);

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent className="max-w-sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onConfirm(password);
          }}
        >
          <ModalHeader>
            <ModalTitle>Turn off two-factor authentication?</ModalTitle>
            <ModalDescription>
              Your password alone will be enough to sign in. Enter it to confirm.
            </ModalDescription>
          </ModalHeader>
          <FormField label="Current password" htmlFor="two_factor_password" required error={error}>
            <PasswordInput
              id="two_factor_password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={confirming}
              autoFocus
            />
          </FormField>
          <ModalFooter>
            <Button type="button" variant="secondary" size="md" className="flex-1" disabled={confirming} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" size="md" className="flex-1" disabled={confirming || !password}>
              {confirming ? "Please wait…" : "Turn off"}
            </Button>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
}
