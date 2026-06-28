import React, { useState, useEffect, useRef } from 'react';
import { Edit3, Plus, Save, Trash2, X, Upload } from 'lucide-react';
import type { Product, NewProduct } from '../interfaces/interfaces';
import '../estilos/EstilosProductos.css';
import { useNavigate } from 'react-router-dom';


interface ProductsPageProps {
  products: Product[];
  newProduct: NewProduct;
  showAddForm: boolean;
  editingProduct: Product | null;
  setShowAddForm: (show: boolean) => void;
  setNewProduct: React.Dispatch<React.SetStateAction<NewProduct>>;
  setEditingProduct: React.Dispatch<React.SetStateAction<Product | null>>;
  addProduct: (imageFile?: File | null) => void;
  updateProduct: (product: Product, imageFile?: File | null) => void;
  deleteProduct: (id: number) => void;
}
 
const ProductsPage: React.FC<ProductsPageProps> = ({
  products,
  newProduct,
  showAddForm,
  editingProduct,
  setShowAddForm,
  setNewProduct,
  setEditingProduct,
  addProduct,
  updateProduct,
  deleteProduct
}) => {
  //Navegación
  const navigate = useNavigate();
  // Previsualización de imágenes
  const [newProductImagePreview, setNewProductImagePreview] = useState<string | null>(null);
  const [editingProductImagePreview, setEditingProductImagePreview] = useState<string | null>(null);
  const [newProductImageFile, setNewProductImageFile] = useState<File | null>(null);

  // Búsqueda y filtrado
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.nombre.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory ? product.categoria === selectedCategory : true;
    return matchesSearch && matchesCategory;
  });

  const [editingCategoryProductId, setEditingCategoryProductId] = useState<number | null>(null);

  const PRODUCTS_PER_PAGE = 12;
  const [currentPageNumber, setCurrentPageNumber] = useState(1);
  const totalPages = Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE);
  const paginatedProducts = filteredProducts.slice(
    (currentPageNumber - 1) * PRODUCTS_PER_PAGE,
    currentPageNumber * PRODUCTS_PER_PAGE
  );

  const [editingImageProductId, setEditingImageProductId] = useState<number | null>(null);
  const [tempImageFile, setTempImageFile] = useState<File | null>(null);
  const [tempImagePreview, setTempImagePreview] = useState<string | null>(null);

  const handleTempImageChange = (e: React.ChangeEvent<HTMLInputElement>, product: Product) => {
    const file = e.target.files?.[0];
    if (file) {
      setTempImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setTempImagePreview(reader.result as string);
        if (editingProduct && editingProduct.id === product.id) {
          setEditingProduct(prev => prev ? { ...prev, imagen: file.name } : null);
        }
      };
      reader.readAsDataURL(file);
    } else {
        if (editingProduct && editingProduct.id === product.id) {
            setEditingProduct(prev => prev ? { ...prev, imagen: '' } : null);
        }
    }
    e.target.value = '';
  };
  
  const inputRefs = useRef<Record<number, HTMLInputElement | null>>({});

  useEffect(() => {
    if (editingImageProductId !== null && inputRefs.current[editingImageProductId]) {
      inputRefs.current[editingImageProductId]?.click();
      setEditingImageProductId(null); // Limpiar para evitar doble apertura
    }
  }, [editingImageProductId]);

  useEffect(() => {
    if (!showAddForm) {
      setNewProductImagePreview(null);
      setNewProductImageFile(null);
    }
    if (!editingProduct) {
      setEditingProductImagePreview(null);
    }
    else {
      setEditingProductImagePreview(null); 
    }
  }, [showAddForm, editingProduct]);

  const handleNewProductImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setNewProduct(prev => ({ ...prev, imagen: file.name }));
      setNewProductImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewProductImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    } else {
      setNewProduct(prev => ({ ...prev, imagen: '' }));
      setNewProductImagePreview(null);
      setNewProductImageFile(null);
    }
  };
  
  const getProductImageUrl = (product: Product | NewProduct): string => {
    if (editingImageProductId === (product as Product).id && tempImagePreview) {
        return tempImagePreview;
    }
    if (editingProduct && editingProduct.id === (product as Product).id && editingProduct.imagen && editingProduct.imagen.startsWith('http')) {
        return editingProduct.imagen;
    }
    if (product.imagen) {
      return `/imagenes/productos/${product.imagen}`;
    }
    return '/imagenes/productos/sinImagen.jpg';
  };

  return (
    <div className="products-page-container">
      <div className="products-page-content">
        {/* Header */}
        <div className="products-header">
            <h1>Gestión de Productos</h1>
            <img src="techito.png" alt="Logo"/>  
        </div>
        <button
            onClick={() => navigate('/inicio')}
            className="products-back-button"
          >
            ←
          </button>

      {/* Toolbar: Botón + Búsqueda */}
        <div className="product-toolbar">
            {/* Botón Agregar Producto */}
            <div className="add-product-button-wrapper">
                <button
                onClick={() => {
                    setShowAddForm(!showAddForm);
                    setNewProduct({
                    nombre: '',
                    precio: 0,
                    costo: 0,
                    categoria: 'paletas',
                    imagen: '',
                    stock: 0
                    });
                    setNewProductImagePreview(null);
                }}
                className="add-product-button"
                >
                <Plus size={24} />
                Agregar Nuevo Producto
                </button>
            </div>

            {/* Filtro por categoría */}
            <div className="product-category-filter">
                <select
                value={selectedCategory}
                onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    setCurrentPageNumber(1); // reiniciar página
                }}
                className="category-select"
                >
                <option value="">Todas las categorías</option>
                <option value="paletas">Paletas</option>
                <option value="helados">Helados</option>
                <option value="congeladas">Congeladas</option>
                <option value="catedrales">Catedrales</option>
                <option value="minis">Minis</option>
                </select>
            </div>

            {/* Barra de búsqueda */}
            <div className="product-search-bar">
                <input
                type="text"
                placeholder="Buscar producto por nombre..."
                value={searchTerm}
                onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPageNumber(1);
                }}
                className="form-input"
                />
            </div>
        </div>


        {/* Formulario Agregar Producto */}
        {showAddForm && (
          <div className="add-product-form">
            <h3>Nuevo Producto</h3>

            <div className="form-grid">
              <input
                type="text"
                placeholder="Nombre del producto"
                value={newProduct.nombre}
                onChange={(e) => setNewProduct(prev => ({...prev, nombre: e.target.value}))}
                className="form-input"
              />
              <input
                type="number"
                placeholder="Precio"
                value={newProduct.precio === 0 ? '' : newProduct.precio}
                onChange={(e) => setNewProduct(prev => ({...prev, precio: parseFloat(e.target.value) || 0}))}
                className="form-input"
              />
              <input
                type="number"
                placeholder="Costo"
                value={newProduct.costo === 0 ? '' : newProduct.costo}
                onChange={(e) => setNewProduct(prev => ({...prev, costo: parseFloat(e.target.value) || 0}))}
                className="form-input"
              />
              <select
                value={newProduct.categoria}
                onChange={(e) => setNewProduct(prev => ({...prev, categoria: e.target.value as 'paletas' | 'helados' | 'congeladas' | 'catedrales' | 'minis'}))}
                className="form-input"
              >
              <option value="">Selecciona Categoría</option>
              <option value="paletas">Paletas</option>
              <option value="helados">Helados</option>
              <option value="congeladas">Congeladas</option>
              <option value="catedrales">Catedrales</option>
              <option value="minis">Minis</option>
              </select>
              <input
                type="number"
                placeholder="Stock inicial"
                value={newProduct.stock === 0 ? '' : newProduct.stock}
                onChange={(e) => setNewProduct(prev => ({...prev, stock: parseInt(e.target.value) || 0}))}
                className="form-input"
              />
              <div className="file-input-wrapper full-width-input">
                <label htmlFor="newProductImage" className="file-input-label">
                  <Upload size={18} />
                  {newProductImagePreview ? 'Cambiar imagen seleccionada' : newProduct.imagen ? `Imagen: ${newProduct.imagen}` : 'Seleccionar imagen (opcional)'}
                </label>
                <input
                  id="newProductImage"
                  type="file"
                  accept="image/*"
                  onChange={handleNewProductImageChange}
                  className="hidden-file-input"
                />
              </div>
              {newProductImagePreview && (
                <div className="image-preview-wrapper full-width-input">
                  <img src={newProductImagePreview} alt="Vista previa" className="image-preview" />
                  <button onClick={() => {
                    setNewProductImagePreview(null);
                    setNewProduct(prev => ({ ...prev, imagen: '' }));
                    const fileInput = document.getElementById('newProductImage') as HTMLInputElement;
                    if (fileInput) fileInput.value = '';
                  }} className="remove-image-preview">
                    <X size={16} /> Eliminar imagen
                  </button>
                </div>
              )}
            </div>
            
            <div className="form-actions">
              <button
                onClick={() => addProduct(newProductImageFile)}
                className="save-button"
              >
                <Save size={20} />
                Guardar
              </button>
              <button
                onClick={() => setShowAddForm(false)}
                className="cancel-button"
              >
                <X size={20} />
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Lista de Productos */}
        <div className="product-list-grid">
          {paginatedProducts.map(product => (
              <div key={product.id} className="product-card">

                {/* Imagen del producto */}
                <div className="product-image-wrapper">
                    <img
                        src={
                            editingImageProductId === product.id && tempImagePreview
                                ? tempImagePreview
                                : getProductImageUrl(
                                    editingProduct && editingProduct.id === product.id
                                        ? editingProduct
                                        : product as Product
                                )
                        }
                        alt={product.nombre}
                        className="product-card-image"
                        onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = '/imagenes/productos/sinImagen.jpg';
                        }}
                    />

                    {/* Input oculto para la edición de imagen */}
                    {/* Lo hacemos visible condicionalmente, pero realmente oculto por CSS */}
                    <input
                        id={`editProductImage-${product.id}`}
                        type="file"
                        accept="image/*"
                        ref={input => {
                            if (input) inputRefs.current[product.id] = input;
                        }}
                        onChange={(e) => handleTempImageChange(e, product)}
                        className="hidden-file-input"
                        // Solo renderiza el input si estamos en modo edición de imagen
                        // o si el producto actual es el que se está editando (para que el ref esté disponible)
                        style={editingImageProductId !== product.id ? { display: 'none' } : undefined}
                    />

                    {/* Botón para editar imagen */}
                    {/* Siempre visible, pero solo activa el input si no estamos editando el producto completo */}
                    {!editingProduct || editingProduct.id !== product.id ? (
                        <button
                            className="edit-image-button"
                            onClick={() => {
                                setEditingProduct(product); // Asegúrate de establecer el producto en edición
                                setTempImageFile(null);
                                setTempImagePreview(null);
                                setEditingImageProductId(product.id); // Esto dispara el useEffect
                            }}
                            title="Editar imagen"
                            type="button"
                        >
                            <Upload size={16} />
                        </button>
                    ) : null}
                </div>

                {/* Contenido principal del producto (info o formulario de edición) */}
                {editingProduct?.id === product.id ? (
                  // MODO EDICIÓN DE FORMULARIO
                  <div className="product-edit-mode-inputs">
                    <span className="form-title">Nombre del producto</span>
                    <input 
                      value={editingProduct.nombre}
                      onChange={(e) => setEditingProduct({...editingProduct, nombre: e.target.value})}
                    />
                    <span className="form-title">Precio del producto</span>
                    <input
                      type="number"
                      value={editingProduct.precio === 0 ? 0 : editingProduct.precio}
                      onChange={(e) => setEditingProduct({...editingProduct, precio: parseFloat(e.target.value) || 0})}
                    />
                    <span className="form-title">Costo del producto</span>
                    <input
                      type="number"
                      placeholder="Costo"
                      value={editingProduct.costo ?? ''}
                      onChange={(e) => setEditingProduct({...editingProduct, costo: parseFloat(e.target.value) || 0})}
                    />
                    <span className="form-title">Stock del producto</span>
                    <input
                      type="number"
                      value={editingProduct.stock === 0 ? '' : editingProduct.stock}
                      onChange={(e) => setEditingProduct({...editingProduct, stock: parseInt(e.target.value) || 0})}
                    />
                    {/* Aquí NO debería ir editingProductImagePreview, ya que el botón de imagen es aparte */}
                    {/* Si se desea una vista previa en este modo, sería con tempImagePreview */}

                    {/* Botones de guardar y cancelar para el formulario de edición */}
                    <div className="product-edit-actions">
                      <button
                        onClick={() => {
                          if (editingProduct) {
                            updateProduct(editingProduct, tempImageFile);
                          }
                          setEditingImageProductId(null);
                          setTempImageFile(null);
                          setTempImagePreview(null);
                        }}
                        className="save-edit-button"
                        type="button"
                      >
                        ✓ Guardar
                      </button>
                      <button
                        onClick={() => {
                          setEditingProduct(null);
                          setEditingImageProductId(null);
                          setTempImageFile(null);
                          setTempImagePreview(null);
                        }}
                        className="cancel-edit-button"
                        type="button"
                      >
                        ✕ Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  // VISTA NORMAL DEL PRODUCTO
                  <div className="product-info">
                    <h3>{product.nombre}</h3>
                    <div className="contenedor-categoria">
                    <span className="product-price-label">Precio:</span>
                      <span className="product-price">
                        ${Number(product.precio || 0).toFixed(2)}
                      </span>
                      {editingCategoryProductId === product.id ? (
                          <select
                              className="form-select"
                              autoFocus
                              value={product.categoria}
                              onChange={(e) => {
                                  const nuevaCategoria = e.target.value as Product["categoria"];
                                  const actualizado = { ...product, categoria: nuevaCategoria };
                                  updateProduct(actualizado);
                                  setEditingCategoryProductId(null);
                              }}
                              onBlur={() => setEditingCategoryProductId(null)}
                          >
                              <option value="paletas">Paletas</option>
                              <option value="helados">Helados</option>
                              <option value="congeladas">Congeladas</option>
                              <option value="catedrales">Catedrales</option>
                              <option value="minis">Minis</option>
                          </select>
                      ) : (
                          <button
                              type="button"
                              className="category-button"
                              onClick={() => setEditingCategoryProductId(product.id)}
                              title="Editar categoría"
                          >
                              {product.categoria}
                          </button>
                      )}
                    </div>
                    <div className="product-cost">
                      <span className="product-cost-label">Costo:</span>
                      <span className="product-cost-value">
                        ${Number(product.costo || 0).toFixed(2)}
                      </span>
                    </div>
                    <div className="product-stock-status">
                      <span className="stock-label">Stock: {product.stock}</span>
                      <span
                        className={`status-badge ${
                          product.stock > 20
                            ? 'high'
                            : product.stock > 10
                            ? 'medium'
                            : 'low'
                        }`}
                      >
                        {product.stock > 20
                          ? 'Bien'
                          : product.stock > 10
                          ? 'Bajo'
                          : 'Crítico'}
                      </span>
                    </div>
                  </div>
                )} {/* FIN del condicional editingProduct?.id === product.id */}

                {/* BOTONES DE EDITAR Y ELIMINAR AQUI (SIEMPRE VISIBLES CUANDO NO ESTÁ EN MODO EDICIÓN DE FORMULARIO) */}
                {/* Esta sección product-card-buttons se muestra solo si el producto NO está en edición de formulario */}
                {!editingProduct || editingProduct.id !== product.id ? (
                  <div className="product-actions">
                    <button
                      onClick={() => setEditingProduct(product)} // Activa el modo de edición del formulario
                      className="edit-button"
                      title="Editar producto"
                      type="button"
                    >
                      <Edit3 size={18} />
                    </button>
                    <button
                      onClick={() => deleteProduct(product.id)}
                      className="delete-button"
                      title="Eliminar producto"
                      type="button"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ) : null}

              </div> // Cierre de product-card
            ))}
        </div> {/* Cierre de product-list-grid */}

        {/* Paginacion */}
        {totalPages > 1 && (  
          <div className="pagination-controls">
            <button
              onClick={() => setCurrentPageNumber((prev) => Math.max(prev - 1, 1))}
              disabled={currentPageNumber === 1}
            >
              Anterior
            </button>

            {[...Array(totalPages)].map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentPageNumber(i + 1)}
                className={currentPageNumber === i + 1 ? 'active-page' : ''}
              >
                {i + 1}
              </button>
            ))}

            <button
              onClick={() => setCurrentPageNumber((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPageNumber === totalPages}
            >
              Siguiente
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductsPage;