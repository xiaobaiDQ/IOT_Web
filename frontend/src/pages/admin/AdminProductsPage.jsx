import { useEffect, useState } from 'react'
import { Package, Plus, Trash2, Edit, X, Save } from 'lucide-react'
import { motion } from 'framer-motion'
import { productAPI } from '../../api'

function ProductFormModal({ product, onClose, onSaved }) {
  const isEdit = !!product
  const [form, setForm] = useState({
    name: product?.name || '',
    product_key: product?.product_key || '',
    description: product?.description || '',
    properties: product?.properties || [],
    actions: product?.actions || [],
  })
  const [saving, setSaving] = useState(false)

  const addProperty = () => {
    setForm({ ...form, properties: [...form.properties, { key: '', type: 'number', name: '' }] })
  }

  const updateProperty = (idx, field, value) => {
    const props = [...form.properties]
    props[idx] = { ...props[idx], [field]: value }
    setForm({ ...form, properties: props })
  }

  const removeProperty = (idx) => {
    setForm({ ...form, properties: form.properties.filter((_, i) => i !== idx) })
  }

  const addAction = () => {
    setForm({ ...form, actions: [...form.actions, { key: '', type: 'boolean', name: '' }] })
  }

  const updateAction = (idx, field, value) => {
    const acts = [...form.actions]
    acts[idx] = { ...acts[idx], [field]: value }
    setForm({ ...form, actions: acts })
  }

  const removeAction = (idx) => {
    setForm({ ...form, actions: form.actions.filter((_, i) => i !== idx) })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (isEdit) {
        await productAPI.update(product.id, form)
      } else {
        await productAPI.create(form)
      }
      onSaved()
    } catch {}
    setSaving(false)
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="glass-card w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-glow-cyan-lg"
      >
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-cyber-border">
          <h2 className="text-lg font-bold text-cyber-text">{isEdit ? '编辑产品' : '创建产品'}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg border border-transparent hover:border-cyber-cyan/20 text-cyber-dim hover:text-cyber-cyan transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-cyber-muted mb-1.5 uppercase tracking-wider">产品名称</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="cyber-input" required />
            </div>
            <div>
              <label className="block text-xs font-medium text-cyber-muted mb-1.5 uppercase tracking-wider">产品Key</label>
              <input value={form.product_key} onChange={(e) => setForm({ ...form, product_key: e.target.value })} className="cyber-input" disabled={isEdit} required />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-cyber-muted mb-1.5 uppercase tracking-wider">描述</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="cyber-input" rows={2} />
          </div>

          {/* Properties */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-1 h-3.5 bg-cyber-cyan rounded-full" />
                <label className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">属性定义</label>
              </div>
              <button type="button" onClick={addProperty} className="text-xs text-cyber-cyan hover:text-cyber-cyan/80 flex items-center transition-colors">
                <Plus className="w-3 h-3 mr-1" /> 添加属性
              </button>
            </div>
            <div className="space-y-2">
              {form.properties.map((prop, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto_auto] gap-2 items-center">
                  <input placeholder="key" value={prop.key} onChange={(e) => updateProperty(idx, 'key', e.target.value)} className="cyber-input text-xs py-1.5 w-full" />
                  <input placeholder="名称" value={prop.name} onChange={(e) => updateProperty(idx, 'name', e.target.value)} className="cyber-input text-xs py-1.5 w-full" />
                  <select value={prop.type} onChange={(e) => updateProperty(idx, 'type', e.target.value)} className="cyber-select text-xs w-full sm:w-auto">
                    <option value="number">number</option>
                    <option value="boolean">boolean</option>
                    <option value="string">string</option>
                  </select>
                  <button type="button" onClick={() => removeProperty(idx)} className="p-2 sm:p-1 text-cyber-dim hover:text-cyber-red transition-colors justify-self-start sm:justify-self-auto">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="w-1 h-3.5 bg-cyber-purple rounded-full" />
                <label className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">控制指令</label>
              </div>
              <button type="button" onClick={addAction} className="text-xs text-cyber-purple hover:text-cyber-purple/80 flex items-center transition-colors">
                <Plus className="w-3 h-3 mr-1" /> 添加指令
              </button>
            </div>
            <div className="space-y-2">
              {form.actions.map((act, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto_auto] gap-2 items-center">
                  <input placeholder="key" value={act.key} onChange={(e) => updateAction(idx, 'key', e.target.value)} className="cyber-input text-xs py-1.5 w-full" />
                  <input placeholder="名称" value={act.name} onChange={(e) => updateAction(idx, 'name', e.target.value)} className="cyber-input text-xs py-1.5 w-full" />
                  <select value={act.type} onChange={(e) => updateAction(idx, 'type', e.target.value)} className="cyber-select text-xs w-full sm:w-auto">
                    <option value="boolean">boolean</option>
                    <option value="number">number</option>
                    <option value="string">string</option>
                  </select>
                  <button type="button" onClick={() => removeAction(idx)} className="p-2 sm:p-1 text-cyber-dim hover:text-cyber-red transition-colors justify-self-start sm:justify-self-auto">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="cyber-btn text-xs px-4 py-2 w-full sm:w-auto">取消</button>
            <button type="submit" disabled={saving} className="cyber-btn-solid text-xs px-4 py-2 flex items-center justify-center w-full sm:w-auto">
              <Save className="w-3.5 h-3.5 mr-1.5" />
              {saving ? '保存中...' : '保存'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  )
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState({ open: false, product: null })

  const fetchProducts = async () => {
    setLoading(true)
    try {
      const res = await productAPI.list()
      setProducts(res.data)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchProducts() }, [])

  const handleDelete = async (product) => {
    if (!window.confirm(`确定删除产品 "${product.name}" 吗？`)) return
    try {
      await productAPI.delete(product.id)
      fetchProducts()
    } catch {}
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-cyber-text tracking-wide">产品管理</h1>
          <p className="text-xs sm:text-sm text-cyber-muted mt-1">管理产品模型与属性定义</p>
        </div>
        <button
          onClick={() => setModal({ open: true, product: null })}
          className="cyber-btn-solid flex items-center justify-center text-sm w-full sm:w-auto"
        >
          <Plus className="w-4 h-4 mr-1.5" /> 创建产品
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="cyber-spinner"></div>
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20">
          <Package className="w-14 h-14 mx-auto mb-4 text-cyber-dim opacity-40" />
          <p className="text-cyber-muted">暂无产品，点击上方按钮创建</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((product, i) => (
            <motion.div
              key={product.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.3 }}
              className="glass-card p-5 group"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center">
                  <div className="w-10 h-10 rounded-lg bg-cyber-purple/10 border border-cyber-purple/20 flex items-center justify-center mr-3">
                    <Package className="w-5 h-5 text-cyber-purple" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-cyber-text text-sm">{product.name}</h3>
                    <p className="text-[11px] text-cyber-dim font-mono">{product.product_key}</p>
                  </div>
                </div>
                <div className="flex">
                  <button
                    onClick={() => setModal({ open: true, product })}
                    className="p-1.5 rounded-lg border border-transparent hover:border-cyber-cyan/20 text-cyber-dim hover:text-cyber-cyan transition-all duration-200"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(product)}
                    className="p-1.5 rounded-lg border border-transparent hover:border-cyber-red/30 text-cyber-dim hover:text-cyber-red transition-all duration-200"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {product.description && (
                <p className="text-xs text-cyber-muted mb-3">{product.description}</p>
              )}

              <div className="border-t border-cyber-border/50 pt-3 space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-cyber-muted">属性数量</span>
                  <span className="data-value font-medium">{product.properties?.length || 0}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-cyber-muted">指令数量</span>
                  <span className="text-cyber-purple font-medium" style={{ textShadow: '0 0 8px rgba(122,92,255,0.3)' }}>
                    {product.actions?.length || 0}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {modal.open && (
        <ProductFormModal
          product={modal.product}
          onClose={() => setModal({ open: false, product: null })}
          onSaved={() => { setModal({ open: false, product: null }); fetchProducts() }}
        />
      )}
    </div>
  )
}
