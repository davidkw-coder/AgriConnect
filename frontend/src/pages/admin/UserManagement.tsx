import { useMemo, useState, type FormEvent } from 'react'
import { ArrowDownToLine, ChevronDown, MoreHorizontal, Search } from 'lucide-react'
import AdminDialog from '../../components/admin/AdminDialog'
import AdminToast from '../../components/admin/AdminToast'
import { useAdminWorkspace } from '../../hooks/useAdminWorkspace'
import { downloadCsv } from '../../utils/downloadCsv'
import type { AdminRole, AdminUser } from '../../types/admin.types'
import { createAdminManagedUser } from '../../api/admin'
import { getApiErrorMessage } from '../../api/client'
import { useLanguage } from '../../i18n/LanguageProvider'

type UserTab = 'All users' | 'Farmers' | 'Buyers' | 'Administrators'
type DialogMode = 'view' | 'invite' | 'status' | null
type UserDraft = Pick<AdminUser, 'name' | 'email' | 'phone' | 'role' | 'district'>
const blankDraft: UserDraft = { name:'', email:'', phone:'', role:'Buyer', district:'' }
export default function UserManagement() {
  const { users, setUserStatus, addUser, loading, error } = useAdminWorkspace()
  const { t } = useLanguage()
  const [activeTab, setActiveTab] = useState<UserTab>('All users')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('All roles')
  const [statusFilter, setStatusFilter] = useState('All statuses')
  const [districtFilter, setDistrictFilter] = useState('District')
  const [page, setPage] = useState(1)
  const [openMenu, setOpenMenu] = useState<string | null>(null)
  const [dialog, setDialog] = useState<DialogMode>(null)
  const [selected, setSelected] = useState<AdminUser | null>(null)
  const [draft, setDraft] = useState<UserDraft>(blankDraft)
  const [message, setMessage] = useState('')
  const [requestError, setRequestError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const pageSize = 8
  const filteredUsers = useMemo(() => users.filter(user => {
    const tabMatches = activeTab === 'All users' || (activeTab === 'Administrators' ? user.role === 'Administrator' : user.role === activeTab.slice(0, -1))
    const roleMatches = roleFilter === 'All roles' || user.role === roleFilter
    const statusMatches = statusFilter === 'All statuses' || user.status === statusFilter
    const districtMatches = districtFilter === 'District' || user.district === districtFilter
    const query = search.trim().toLowerCase()
    return tabMatches && roleMatches && statusMatches && districtMatches &&
      (!query || `${user.name} ${user.email} ${user.phone}`.toLowerCase().includes(query))
  }), [users, activeTab, roleFilter, statusFilter, districtFilter, search])
  const pages = Math.max(1, Math.ceil(filteredUsers.length / pageSize))
  const visibleUsers = filteredUsers.slice((page - 1) * pageSize, page * pageSize)
  const countForRole = (role: AdminRole) => users.filter(user => user.role === role).length
  const tabCounts: Record<UserTab, string> = {
    'All users':users.length.toLocaleString(),
    Farmers:countForRole('Farmer').toLocaleString(),
    Buyers:countForRole('Buyer').toLocaleString(),
    Administrators:countForRole('Administrator').toLocaleString(),
  }
  const resetPage = () => setPage(1)
  const showDialog = (mode: DialogMode, user?: AdminUser) => {
    setOpenMenu(null)
    setSelected(user ?? null)
    setDraft(user ? { name:user.name, email:user.email, phone:user.phone, role:user.role === 'Administrator' ? 'Buyer' : user.role, district:user.district } : blankDraft)
    setDialog(mode)
  }
  const submitUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setRequestError('')
    setSubmitting(true)
    try {
      const created = await createAdminManagedUser({
        name:draft.name,
        email:draft.email,
        phone:draft.phone,
        role:draft.role === 'Farmer' ? 'FARMER' : 'BUYER',
        district:draft.district,
        generalLocation:(event.currentTarget.elements.namedItem('generalLocation') as HTMLInputElement | null)?.value,
      })
      addUser(created.user)
      setMessage(created.temporaryPassword
        ? `Account created. Share this temporary password securely: ${created.temporaryPassword}`
        : 'Account created successfully.')
      setDialog(null)
    } catch (requestError) {
      setRequestError(getApiErrorMessage(requestError, 'Could not create this account.'))
    } finally {
      setSubmitting(false)
    }
  }
  const confirmStatus = async () => {
    if (!selected) return
    try {
      await setUserStatus(selected.id, selected.status === 'Active' ? 'Suspended' : 'Active')
      setMessage(selected.status === 'Active' ? 'User suspended.' : 'User reactivated.')
      setDialog(null)
    } catch (requestError) {
      setRequestError(getApiErrorMessage(requestError, 'Could not update this account.'))
    }
  }
  const exportUsers = () => {
    downloadCsv('agriconnect-users.csv', [['Name','Email','Phone','Role','District','Joined','Status'], ...filteredUsers.map(user => [user.name,user.email,user.phone,user.role,user.district,user.joined,user.status])])
    setMessage(t('User list downloaded.'))
  }
  const updateFilter = (setter: (value: string) => void, value: string) => { setter(value); resetPage() }

  return (
    <div className="admin-page">
      <div className="admin-page-heading">
        <div><span className="admin-breadcrumb">{t('OPERATIONS / USER MANAGEMENT')}</span><h1>{t('User management')}</h1><p>{t('Manage accounts, permissions, and community access.')}</p></div>
        <button className="admin-primary-button" onClick={() => showDialog('invite')}>+ {t('Invite user')}</button>
      </div>
      {(error||requestError)&&<p className="admin-form-error" role="alert">{t(requestError||error||'')}</p>}
      <div className="admin-user-tabs" role="tablist" aria-label={t('User role')}>
        {(['All users','Farmers','Buyers','Administrators'] as UserTab[]).map(tab => <button key={tab} role="tab" aria-selected={activeTab === tab} className={activeTab === tab ? 'active' : ''} onClick={() => { setActiveTab(tab); resetPage() }}><span>{t(tab)}</span><strong>{tabCounts[tab]}</strong></button>)}
      </div>
      <section className="admin-panel admin-users-panel">
        <div className="admin-users-controls">
          <label className="admin-user-search"><Search size={12}/><input aria-label={t('Search users')} placeholder={t('Search by name, email, or phone')} value={search} onChange={event => updateFilter(setSearch, event.target.value)}/></label>
          <label className="admin-select-wrap"><select aria-label={t('Filter by role')} value={roleFilter} onChange={event => updateFilter(setRoleFilter, event.target.value)}><option value="All roles">{t('All roles')}</option><option value="Farmer">{t('Farmer')}</option><option value="Buyer">{t('Buyer')}</option><option value="Administrator">{t('Administrator')}</option></select><ChevronDown size={12}/></label>
          <label className="admin-select-wrap"><select aria-label={t('Filter by status')} value={statusFilter} onChange={event => updateFilter(setStatusFilter, event.target.value)}><option value="All statuses">{t('All statuses')}</option><option value="Active">{t('Active')}</option><option value="Suspended">{t('Suspended')}</option><option value="Inactive">{t('Inactive')}</option></select><ChevronDown size={12}/></label>
          <label className="admin-select-wrap"><select aria-label={t('Filter by district')} value={districtFilter} onChange={event => updateFilter(setDistrictFilter, event.target.value)}><option value="District">{t('District')}</option>{Array.from(new Set(users.map(user => user.district))).sort().map(district => <option key={district}>{district}</option>)}</select><ChevronDown size={12}/></label>
          <button className="admin-icon-button admin-users-export" aria-label="Export users" onClick={exportUsers}><ArrowDownToLine size={15}/></button>
        </div>
        <div className="admin-users-table-wrap">
          <div className="admin-users-table">
            <div className="admin-user-row admin-user-table-head"><span>{t('NAME / CONTACT')}</span><span>{t('ROLE')}</span><span>{t('DISTRICT')}</span><span>{t('JOINED')}</span><span>{t('STATUS')}</span><span>{t('VERIFICATION')}</span><span></span></div>
            {loading&&<p>{t('Loading accounts…')}</p>}
            {visibleUsers.map(user => <div className="admin-user-row" key={user.id}>
              <div className="admin-user-name"><strong>{user.name}</strong><small>{user.email}</small></div>
              <span>{t(user.role === 'Administrator' ? 'Admin' : user.role)}</span><span>{user.district}</span><span>{user.joined}</span>
              <span><em className={`admin-status-pill ${user.status.toLowerCase()}`}>{t(user.status)}</em></span>
              <span>{user.verification ? <em className={`admin-status-pill ${user.verification.toLowerCase()}`}>{t(user.verification)}</em> : '—'}</span>
              <div className="admin-user-actions">
                <button aria-label={`Actions for ${user.name}`} onClick={() => setOpenMenu(openMenu === user.id ? null : user.id)}><MoreHorizontal size={17}/></button>
                {openMenu === user.id && <div className="admin-action-menu">
                  <button onClick={() => showDialog('view', user)}>{t('View details')}</button>
                  <button className={user.status === 'Active' ? 'danger' : ''} onClick={() => showDialog('status', user)}>{t(user.status === 'Active' ? 'Suspend user' : 'Reactivate user')}</button>
                </div>}
              </div>
            </div>)}
            {!visibleUsers.length && <div className="admin-table-empty">{t('No users match these search and filter options.')}</div>}
          </div>
        </div>
        <div className="admin-users-footer"><span>{t('Showing')} {filteredUsers.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filteredUsers.length)} {t('of')} {filteredUsers.length.toLocaleString()} {t('loaded users')}</span><div><button disabled={page === 1} onClick={() => setPage(value => value - 1)}>← {t('Previous')}</button><button disabled={page >= pages} onClick={() => setPage(value => value + 1)}>{t('Next')} →</button></div></div>
      </section>
      <AdminToast message={t(message)} onClose={() => setMessage('')}/>
      {dialog === 'view' && selected && <AdminDialog title={t('User details')} onClose={() => setDialog(null)}>
        <div className="admin-user-detail"><img src={selected.image} alt=""/><div><strong>{selected.name}</strong><span>{selected.role}</span></div></div>
        <dl className="admin-detail-list"><div><dt>{t('Email')}</dt><dd>{selected.email}</dd></div><div><dt>{t('Phone')}</dt><dd>{selected.phone}</dd></div><div><dt>{t('District')}</dt><dd>{selected.district}</dd></div><div><dt>{t('Joined')}</dt><dd>{selected.joined}</dd></div><div><dt>{t('Account status')}</dt><dd>{t(selected.status)}</dd></div></dl>
        <button className="admin-primary-button full-width" onClick={() => setDialog(null)}>{t('Done')}</button>
      </AdminDialog>}
      {dialog === 'invite' && <AdminDialog title={t('Create user account')} onClose={() => setDialog(null)}>
        <p className="admin-dialog-description">{t('The account will be created on AgriConnect and must change its temporary password at first sign-in.')}</p>
        <form className="admin-modal-form" onSubmit={submitUser}>
          <label>{t('Full name')}<input required minLength={2} value={draft.name} onChange={event => setDraft(value => ({ ...value, name:event.target.value }))}/></label>
          <label>{t('Email address')}<input required type="email" value={draft.email} onChange={event => setDraft(value => ({ ...value, email:event.target.value }))}/></label>
          <label>{t('Phone number')}<input required value={draft.phone} onChange={event => setDraft(value => ({ ...value, phone:event.target.value }))}/></label>
          <label>{t('Role')}<select value={draft.role === 'Administrator' ? 'Buyer' : draft.role} onChange={event => setDraft(value => ({ ...value, role:event.target.value as AdminRole }))}><option>Farmer</option><option>Buyer</option></select></label>
          {draft.role === 'Farmer'&&<><label>{t('District')}<input name="district" required value={draft.district} onChange={event => setDraft(value => ({ ...value, district:event.target.value }))}/></label><label>{t('Village / general location')}<input name="generalLocation" required/></label></>}
          {requestError&&<p className="admin-form-error" role="alert">{t(requestError)}</p>}
          <div className="admin-modal-actions"><button type="button" className="admin-outline-button" onClick={() => setDialog(null)}>{t('Cancel')}</button><button className="admin-primary-button" type="submit" disabled={submitting}>{submitting?t('Creating…'):t('Create account')}</button></div>
        </form>
      </AdminDialog>}
      {dialog === 'status' && selected && <AdminDialog title={t(selected.status === 'Active' ? 'Suspend this user?' : 'Reactivate this user?')} onClose={() => setDialog(null)}>
        <p className="admin-dialog-description">{t(selected.status === 'Active' ? 'This user will no longer be able to access their AgriConnect account.' : 'This user will regain access to their AgriConnect account.')}</p>
        <div className="admin-modal-actions"><button className="admin-outline-button" onClick={() => setDialog(null)}>{t('Cancel')}</button><button className={selected.status === 'Active' ? 'admin-danger-button' : 'admin-primary-button'} onClick={confirmStatus}>{t(selected.status === 'Active' ? 'Suspend user' : 'Reactivate user')}</button></div>
      </AdminDialog>}
    </div>
  )
}
