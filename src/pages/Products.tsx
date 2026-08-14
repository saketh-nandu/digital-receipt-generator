import { useState, useEffect, useMemo } from 'react';
import { Plus, Search, Pencil, Trash2, Package, X } from 'lucide-react';
import {
  getAllProducts,
  saveProduct,
  deleteProduct,
  type Product,
} from '@/lib/db';
import { useToast } from '@/components/Toast';
import Modal from '@/components/Modal';
import EmptyState from '@/components/EmptyState';

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState('');
  const { show } = useToast();

  const load = async () => {
    setProducts(await getAllProducts());
  };

  useEffect(() => {
    load();
  }, []);

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category).filter(Boolean))].sort(),
    [products]
  );

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        !search ||
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.category.toLowerCase().includes(search.toLowerCase());
      const matchCat = !filterCat || p.category === filterCat;
      return matchSearch && matchCat;
    });
  }, [products, search, filterCat]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setCategory('');
    setPrice('');
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setName(p.name);
    setCategory(p.category);
    setPrice(String(p.price));
    setModalOpen(true);
  };

  const handleSave = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      show('Product name cannot be empty', 'error');
      return;
    }
    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum < 0) {
      show('Price cannot be negative', 'error');
      return;
    }
    const dup = products.find(
      (p) => p.name.toLowerCase() === trimmedName.toLowerCase() && p.id !== editing?.id
    );
    if (dup) {
      show('A product with this name already exists', 'error');
      return;
    }
    await saveProduct({
      id: editing?.id,
      name: trimmedName,
      category: category.trim() || 'Uncategorized',
      price: priceNum,
    });
    setModalOpen(false);
    show(editing ? 'Product updated' : 'Product added');
    load();
  };

  const handleDelete = async (p: Product) => {
    if (!confirm(`Delete "${p.name}"?`)) return;
    await deleteProduct(p.id);
    show('Product deleted');
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">Products</h1>
          <p className="text-sm text-stone-400 mt-1">Manage your frequently sold items for quick billing.</p>
        </div>
        <button onClick={openAdd} className="btn-primary self-start sm:self-auto">
          <Plus size={18} />
          Add Product
        </button>
      </div>

      {/* Search + filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            className="input pl-10"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input sm:w-48"
          value={filterCat}
          onChange={(e) => setFilterCat(e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Table / list */}
      {products.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<Package size={28} />}
            title="No products yet"
            message="Add your frequently sold products to make billing faster."
            action={
              <button onClick={openAdd} className="btn-primary">
                <Plus size={18} />
                Add Product
              </button>
            }
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="card py-12 text-center">
          <p className="text-sm text-stone-400">No products match your search.</p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="card overflow-hidden hidden sm:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-100 bg-stone-50/50">
                  <th className="text-left font-semibold text-stone-500 px-5 py-3">Product</th>
                  <th className="text-left font-semibold text-stone-500 px-5 py-3">Category</th>
                  <th className="text-right font-semibold text-stone-500 px-5 py-3">Price</th>
                  <th className="text-right font-semibold text-stone-500 px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-stone-50/50 transition">
                    <td className="px-5 py-3 font-medium text-stone-700">{p.name}</td>
                    <td className="px-5 py-3">
                      <span className="inline-flex rounded-md bg-stone-100 px-2 py-0.5 text-xs font-medium text-stone-600">
                        {p.category}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-stone-700 tabular-nums">
                      ₹{p.price.toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => openEdit(p)} className="btn-ghost px-2 py-1.5">
                          <Pencil size={16} />
                        </button>
                        <button onClick={() => handleDelete(p)} className="btn-ghost px-2 py-1.5 text-red-500 hover:bg-red-50 hover:text-red-600">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="sm:hidden space-y-2.5">
            {filtered.map((p) => (
              <div key={p.id} className="card p-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-stone-700 text-sm">{p.name}</p>
                  <p className="text-xs text-stone-400 mt-0.5">
                    <span className="inline-flex rounded bg-stone-100 px-1.5 py-0.5">{p.category}</span>
                    {' · '}₹{p.price.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(p)} className="btn-ghost px-2 py-1.5">
                    <Pencil size={16} />
                  </button>
                  <button onClick={() => handleDelete(p)} className="btn-ghost px-2 py-1.5 text-red-500 hover:bg-red-50">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Add/Edit modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Product' : 'Add Product'}>
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="pName">Product Name <span className="text-red-500">*</span></label>
            <input
              id="pName"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Coke"
              autoFocus
            />
          </div>
          <div>
            <label className="label" htmlFor="pCat">Category</label>
            <input
              id="pCat"
              className="input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Drinks"
              list="cat-list"
            />
            <datalist id="cat-list">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="label" htmlFor="pPrice">Selling Price <span className="text-red-500">*</span></label>
            <input
              id="pPrice"
              type="number"
              min={0}
              step="0.5"
              className="input"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="40"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setModalOpen(false)} className="btn-secondary">
              <X size={16} />
              Cancel
            </button>
            <button onClick={handleSave} className="btn-primary">
              {editing ? 'Update' : 'Add'} Product
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
