import { Button } from './Button'
import { Dialog, DialogActions } from './Dialog'
import { ErrorMessage } from './feedback'

interface ConfirmDialogProps {
  title: string
  message: string
  confirmLabel: string
  error: Error | null
  isPending: boolean
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  error,
  isPending,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Dialog title={title} onClose={onClose}>
      <p className="mb-3">{message}</p>
      <ErrorMessage error={error} />
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="danger" disabled={isPending} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
