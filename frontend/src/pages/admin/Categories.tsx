import { useMemo, useRef, useState } from 'react'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Check, ChevronDown, MoreHorizontal, Plus, Shapes } from 'lucide-react'
import AdminToast from '../../components/admin/AdminToast'
import { getApiErrorMessage } from '../../api/client'
import { useCategories } from '../../hooks/useCategories'
import type { ProductCategory } from '../../types/category.types'
import { useLanguage } from '../../i18n/LanguageProvider'

const categorySchema = z.object({
  name:z.string().trim().min(2, 'Enter a category name.'),
  slug:z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens.'),
  parentCategoryId:z.string(),
  description:z.string(),
  active:z.boolean(),
})
type CategoryFormValues = z.infer<typeof categorySchema>
const defaultValues: CategoryFormValues = { name:'', slug:'', parentCategoryId:'', description:'', active:true }
const slugify = (value: string) => value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export default function Categories() {
  const { categories, uncategorizedCount, loading, error, saveCategory, toggleCategory, removeCategory } = useCategories()
  const { t } = useLanguage()
  const [editing, setEditing] = useState<ProductCategory | null>(null)
  const [menuId, setMenuId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ProductCategory | null>(null)
  const [sortMode, setSortMode] = useState<'featured' | 'name' | 'products'>('featured')
  const [toast, setToast] = useState('')
  const [saving, setSaving] = useState(false)
  const formRef = useRef<HTMLElement>(null)
  const { register, handleSubmit, reset, setValue, setError, formState:{ errors } } = useForm<CategoryFormValues>({
    resolver:zodResolver(categorySchema),
    defaultValues,
  })
  const sortedCategories = useMemo(() => sortMode === 'featured' ? categories : [...categories].sort((a, b) => sortMode === 'name' ? a.name.localeCompare(b.name) : b.productCount - a.productCount), [categories, sortMode])

  const resetForm = () => {
    setEditing(null)
    reset(defaultValues)
  }
  const beginEdit = (category: ProductCategory) => {
    setEditing(category)
    reset({ name:category.name, slug:category.slug, parentCategoryId:category.parentCategoryId ?? '', description:category.description, active:category.active })
    setMenuId(null)
    formRef.current?.scrollIntoView({ behavior:'smooth', block:'nearest' })
  }
  const onSubmit = async (values: CategoryFormValues) => {
    const duplicate = categories.some(category => category.slug === values.slug && category.id !== editing?.id)
    if (duplicate) {
      setError('slug', { type:'duplicate', message:t('A category already uses this URL slug.') })
      return
    }
    const category: ProductCategory = {
      id:editing?.id ?? `cat-${values.slug}`,
      name:values.name.trim(),
      slug:values.slug,
      description:values.description.trim(),
      productSummary:editing?.productSummary ?? t('No products yet'),
      productCount:editing?.productCount ?? 0,
      active:values.active,
      createdAt:editing?.createdAt ?? 'Today',
      ...(values.parentCategoryId ? { parentCategoryId:values.parentCategoryId } : {}),
    }
    setSaving(true)
    try {
      await saveCategory(category)
      setToast(t(editing ? 'Category updated.' : 'Category created.'))
      resetForm()
    } catch (requestError) {
      setToast(getApiErrorMessage(requestError, 'Could not save this category.'))
    } finally {
      setSaving(false)
    }
  }

  const nameInput = register('name')
  const formTitle = editing ? 'Edit category' : 'Add new category'

  return (
    <div className="admin-page categories-page">
      <div className="admin-page-heading">
        <div><span className="admin-breadcrumb">{t('OPERATIONS / CATEGORIES')}</span><h1>{t('Categories')}</h1><p>{t('Organize the marketplace so buyers can find the right products.')}</p></div>
        <button className="admin-primary-button" onClick={() => { resetForm(); formRef.current?.scrollIntoView({ behavior:'smooth', block:'nearest' }) }}><Plus size={13}/> {t('Add category')}</button>
      </div>

      <section className="admin-panel category-stats" aria-label="Category overview">
        <div><span>{t('Active categories')}</span><strong>{categories.filter(category => category.active).length}</strong></div>
        <div><span>{t('Subcategories')}</span><strong>{categories.filter(category => category.parentCategoryId).length}</strong></div>
        <div><span>{t('Categorized products')}</span><strong>{categories.reduce((total, category) => total + category.productCount, 0).toLocaleString('en-US')}</strong></div>
        <div><span>{t('Uncategorized')}</span><strong>{uncategorizedCount}</strong></div>
      </section>
      {error && <p className="admin-form-error" role="alert">{t(error)}</p>}

      <div className="categories-layout">
        <section className="admin-panel categories-list-panel">
          <div className="category-list-heading"><h2>{t('Marketplace categories')}</h2><label className="category-sort"><span className="sr-only">{t('Sort categories')}</span><span className="category-sort-label">{sortMode === 'products' ? t('Most products') : t('Sort by name')}</span><select value={sortMode === 'products' ? 'products' : 'name'} onChange={event => setSortMode(event.target.value as 'name' | 'products')}><option value="name">{t('Sort by name')}</option><option value="products">{t('Most products')}</option></select><ChevronDown size={12}/></label></div>
          <div className="category-table-scroll">
            <div className="category-table">
              <div className="category-table-row category-table-head"><span>{t('CATEGORY')}</span><span>{t('PRODUCTS')}</span><span>{t('VISIBILITY')}</span><span>{t('ACTIONS')}</span></div>
              {sortedCategories.map(category => <div className="category-table-row" key={category.id}>
                <div className="category-name"><strong>{t(category.name)}</strong><small>{t(category.productSummary)}</small></div>
                <strong className="category-count">{category.productCount.toLocaleString('en-US')}</strong>
                <span className={`category-visibility${category.active ? '' : ' inactive'}`}>{category.active ? t('Visible') : t('Hidden')}</span>
                <div className="category-row-actions"><button className="category-edit-button" onClick={() => beginEdit(category)}>{t('Edit')}</button><button className="category-more-button" aria-label={`${t('Actions for')} ${category.name}`} aria-expanded={menuId === category.id} onClick={() => setMenuId(menuId === category.id ? null : category.id)}><MoreHorizontal size={15}/></button>
                  {menuId === category.id && <div className="admin-action-menu"><button disabled={saving} onClick={() => {
                    setMenuId(null)
                    void toggleCategory(category.id, !category.active)
                      .then(() => setToast(t(category.active ? 'Category hidden from the marketplace.' : 'Category is now visible.')))
                      .catch(requestError => setToast(getApiErrorMessage(requestError, 'Could not update category visibility.')))
                  }}>{category.active ? t('Hide category') : t('Make visible')}</button><button onClick={() => { setDeleteTarget(category); setMenuId(null) }} className="danger">{t('Delete category')}</button></div>}
                </div>
              </div>)}
              {loading && <div className="admin-table-empty">{t('Loading categories…')}</div>}
              {!loading && categories.length === 0 && <div className="admin-table-empty"><Shapes size={23}/><strong>{t('No categories yet')}</strong><span>{t('Add a category to help buyers browse products.')}</span></div>}
            </div>
          </div>
        </section>

        <section ref={formRef} className="admin-panel category-form-panel">
          <h2>{t(formTitle)}</h2><p>{t('Keep category names short and clear.')}</p>
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <label>{t('Category name')} *<input {...nameInput} placeholder={t('e.g. Herbs & spices')} onChange={event => { void nameInput.onChange(event); if (!editing) setValue('slug', slugify(event.target.value)) }}/>{errors.name && <small className="admin-field-error">{t(errors.name.message ?? '')}</small>}</label>
            <label>{t('URL slug')}<input {...register('slug')} placeholder="herbs-and-spices"/>{errors.slug && <small className="admin-field-error">{t(errors.slug.message ?? '')}</small>}</label>
            <label>{t('Parent category')}<select {...register('parentCategoryId')}><option value="">{t('None — top-level category')}</option>{categories.filter(category => category.id !== editing?.id).map(category => <option key={category.id} value={category.id}>{t(category.name)}</option>)}</select></label>
            <label>{t('Description')}<textarea {...register('description')} placeholder={t('Help buyers understand this category...')}/></label>
            <label className="category-visible-toggle"><span><strong>{t('Visible in marketplace')}</strong><small>{t('New categories appear in search filters.')}</small></span><input type="checkbox" {...register('active')}/><i aria-hidden="true"/></label>
            <div className="category-form-actions"><button type="button" className="admin-outline-button" onClick={resetForm} disabled={saving}>{t('Cancel')}</button><button type="submit" className="admin-primary-button" disabled={saving}><Check size={12}/>{saving ? t('Saving…') : editing ? t('Save changes') : t('Create category')}</button></div>
          </form>
        </section>
      </div>

      {deleteTarget && <div className="admin-modal-backdrop"><div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="delete-category-heading"><h2 id="delete-category-heading">{t('Delete category')} {deleteTarget.name}?</h2><p className="admin-dialog-description">{deleteTarget.productCount > 0
        ? `${deleteTarget.productCount.toLocaleString('en-US')} ${t('listings use this category. Hide it instead to keep those listings intact.')}`
        : t('This category has no listings and can be removed.')}</p><div className="admin-modal-actions"><button className="admin-outline-button" onClick={() => setDeleteTarget(null)}>{t('Cancel')}</button><button className="admin-danger-button" disabled={saving || deleteTarget.productCount > 0} onClick={() => {
          setSaving(true)
          void removeCategory(deleteTarget.id)
            .then(() => {
              setDeleteTarget(null)
              setToast(t('Category deleted.'))
            })
            .catch(requestError => setToast(getApiErrorMessage(requestError, 'Could not delete this category.')))
            .finally(() => setSaving(false))
        }}>{t('Delete category')}</button></div></div></div>}
      <AdminToast message={t(toast)} onClose={() => setToast('')}/>
    </div>
  )
}
