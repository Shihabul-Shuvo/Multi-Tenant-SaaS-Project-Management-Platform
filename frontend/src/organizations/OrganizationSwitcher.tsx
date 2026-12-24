import { useState } from 'react'
import { Link } from 'react-router'
import type { Organization } from '../api/types'
import { ROLE_LABELS } from '../lib/labels'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { Dropdown } from '../ui/Dropdown'
import { ChevronIcon } from '../ui/icons'
import { MENU_ITEM } from '../ui/styles'
import { CreateOrganizationForm } from './CreateOrganizationForm'

interface OrganizationSwitcherProps {
  current: Organization
  organizations: Organization[]
}

export function OrganizationSwitcher({ current, organizations }: OrganizationSwitcherProps) {
  const [isCreating, setIsCreating] = useState(false)
  const closeDialog = () => setIsCreating(false)

  return (
    <>
      <Dropdown
        label={`Organization: ${current.name}. Switch organization`}
        trigger={
          <>
            <span className="truncate">{current.name}</span>
            <ChevronIcon />
          </>
        }
        triggerClassName="flex h-9 max-w-52 items-center gap-1 rounded px-2 font-semibold hover:bg-canvas"
        panelClassName="left-0 w-64 p-1"
      >
        {(close) => (
          <>
            <ul className="max-h-72 overflow-y-auto">
              {organizations.map((organization) => (
                <li key={organization.id}>
                  <Link
                    to={`/${organization.slug}`}
                    onClick={close}
                    aria-current={organization.id === current.id || undefined}
                    className={`${MENU_ITEM} aria-[current]:bg-accent-soft`}
                  >
                    <span className="block truncate font-medium">{organization.name}</span>
                    <span className="text-xs text-muted">{ROLE_LABELS[organization.role]}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-1 border-t border-line pt-1">
              <button
                type="button"
                className={MENU_ITEM}
                onClick={() => {
                  close()
                  setIsCreating(true)
                }}
              >
                New organization
              </button>
            </div>
          </>
        )}
      </Dropdown>
      {isCreating && (
        <Dialog title="New organization" onClose={closeDialog}>
          <CreateOrganizationForm
            onCreated={closeDialog}
            cancelButton={<Button onClick={closeDialog}>Cancel</Button>}
          />
        </Dialog>
      )}
    </>
  )
}
