import React from 'react';
import { Package, TrendingUp, Calendar, DollarSign, ShoppingCart } from 'lucide-react';
import type { Product, SalesStats } from '../interfaces/interfaces';
import '../estilos/EstilosInicio.css';
import { useNavigate } from 'react-router-dom';

interface HomePageProps {
  statsData: SalesStats;
  products: Product[];
}

const HomePage: React.FC<HomePageProps> = ({  statsData, products }) => {
    const navigate = useNavigate();
    return (
  <div className="home-page-container">
    <div className="home-page-content">
      {/* Header */}
      <div className="home-header">
        <h1>
            PALETERIA EL TECHITO
        </h1>
        <img src="techito.png" alt="Logo" className="home-logo" />
      </div>

      {/* Navegación */}
      <div className="home-navigation">
        <button
          onClick={() => navigate('/productos')}
          className="home-navigation-button" // Usaremos esta clase para definir el estilo del botón
        >
          <Package size={24} />
          Gestionar Productos
        </button>
        <button
             onClick={() => navigate('/punto-venta')}
          className="bg-gradient-to-r from-orange-500 to-amber-400 hover:from-orange-600 hover:to-amber-500 text-white px-8 py-4 rounded-2xl font-semibold transition-all duration-300 transform hover:scale-105 shadow-lg flex items-center gap-3"
        >
          <ShoppingCart size={24} />
          Realizar Venta
        </button>
        <button
          onClick={() => navigate('/ventas')}
          className="home-navigation-button" // Clase para el segundo botón si tiene un gradiente ligeramente diferente
        >
          <TrendingUp size={24} />
          Ver Ventas
        </button>
      </div>

      {/* Estadísticas */}
      <div className="home-stats-grid">
        <div className="home-stat-card">
          <div className="home-stat-header">
            <h3>Ventas Diarias</h3>
            <Calendar className="home-stat-icon-pink" size={24} /> {/* Clase para iconos de color rosa */}
          </div>
          <p>${statsData.dia.toFixed(2)}</p>
        </div>
        <div className="home-stat-card">
          <div className="home-stat-header">
            <h3>Ventas Semanales</h3>
            <TrendingUp className="home-stat-icon-rose" size={24} /> {/* Clase para iconos de color rosa (rose) */}
          </div>
          <p>${statsData.semana.toFixed(2)}</p>
        </div>
        <div className="home-stat-card">
          <div className="home-stat-header">
            <h3>Ventas Mensuales</h3>
            <DollarSign className="home-stat-icon-pink" size={24} />
          </div>    
          <p>${statsData.mes.toFixed(2)}</p>
        </div>
      </div>

      {/* Productos Destacados */}
      <div className="home-featured-products-section">
        <h2>
          Nuestros Productos Más Populares
        </h2>
        <div className="home-product-grid">
          {products.slice(0, 4).map(product => (
            <div key={product.id} className="home-product-card">
               {/* Imagen del producto */}
               <img
                  src={
                    product.imagen.startsWith('http')
                      ? product.imagen
                      : `/imagenes/productos/${product.imagen}`
                  }
                  alt={product.nombre}
                  className="product-image"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/imagenes/productos/sinImagen.jpg';
                  }}
                  /> 
                  
              <h3>{product.nombre}</h3>
              <div className="home-product-details">
                <span className="price">${product.precio}</span>
                <span className="stock">Stock: {product.stock}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
);
}
export default HomePage;