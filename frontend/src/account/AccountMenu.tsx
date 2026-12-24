import { useState } from 'react'
import { signOut } from '../auth/session'
import { Avatar } from '../ui/Avatar'
import { Dropdown } from '../ui/Dropdown'
import { MENU_ITEM } from '../ui/styles'
import type { User } from '../api/types'
import { ChangePasswordDialog } from './ChangePasswordDialog'
import { ProfileDialog } from './ProfileDialog'

export function AccountMenu({ user }: { user: User }) {
  const [openDialog, setOpenDialog] = useState<'profile' | 'password' | null>(null)
  const closeDialog = () => setOpenDialog(null)

  return (
    <>
      <Dropdown
        label="Account"
        trigger={<Avatar user={user} />}
        triggerClassName="flex size-9 items-center justify-center rounded hover:bg-canvas"
        panelClassName="right-0 w-60 p-1"
      >
        {(close) => (
          <>
            <div className="mb-1 border-b border-line px-2.5 py-2">
              <p className="truncate font-medium">{user.full_name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
            <button
              type="button"
              className={MENU_ITEM}
              onClick={() => {
                close()
                setOpenDialog('profile')
              }}
            >
              Edit profile
            </button>
            <button
              type="button"
              className={MENU_ITEM}
              onClick={() => {
                close()
                setOpenDialog('password')
              }}
            >
              Change password
            </button>
            <button type="button" className={MENU_ITEM} onClick={() => signOut()}>
              Sign out
            </button>
          </>
        )}
      </Dropdown>
      {openDialog === 'profile' && <ProfileDialog user={user} onClose={closeDialog} />}
      {openDialog === 'password' && <ChangePasswordDialog user={user} onClose={closeDialog} />}
    </>
  )
}
