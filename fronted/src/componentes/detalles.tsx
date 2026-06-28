import React, { useState, useMemo } from 'react';
import { CheckCircle } from 'lucide-react';
import type { Sale, Loan, Product, SaleItem } from '../interfaces/interfaces';
import type { JSX } from 'react/jsx-runtime';

interface SalesLoanListProps {
  title: string;
  list: Sale[] | Loan[];
  currentPage: number;
  setCurrentPage: (page: number) => void;
  navigationControls?: JSX.Element;
  products: Product[];
  markLoanAsPaid: (loanId: number) => void;
  SALES_PER_PAGE: number;
  renderPaginationControls: (totalItems: number, currentPage: number, setCurrentPage: (page: number) => void) => JSX.Element | null;
  isLoanList: boolean;
}

const SalesLoanList: React.FC<SalesLoanListProps> = ({
  title,
  list,
  currentPage,
  setCurrentPage,
  navigationControls,
  products,
  markLoanAsPaid,
  SALES_PER_PAGE,
  renderPaginationControls,
  isLoanList,
}) => {
  const [expandedItemId, setExpandedItemId] = useState<number | null>(null);

  const handleToggleExpandItem = (itemId: number) => {
    setExpandedItemId(expandedItemId === itemId ? null : itemId);
  };

  const startIndex = (currentPage - 1) * SALES_PER_PAGE;
  const endIndex = startIndex + SALES_PER_PAGE;
  const paginatedItems = useMemo(() => list.slice().reverse().slice(startIndex, endIndex), [list, startIndex, endIndex]);

  const colSpanCount = isLoanList ? 6 : 5;

  return (
    <div className="sales-recent-list-container">
      <div className="sales-list-header-with-nav">
        <h2>{title}</h2>
        {navigationControls}
      </div>
      {list.length === 0 ? (
        <p className="sales-no-data-message">No hay {isLoanList ? 'préstamos' : 'ventas'} registradas para este período.</p>
      ) : (
        <>
          <div className="sales-table-wrapper">
            <table className="sales-table">
              <thead>
                <tr className="sales-table-header-row">
                  <th>ID</th>
                  <th>{isLoanList ? 'Monto Préstamo' : 'Monto Total'}</th>
                  {isLoanList && <th>Descripción</th>}
                  {isLoanList && <th>Estado</th>}
                  {!isLoanList && <th>Ganancia Estimada</th>}
                  <th>Fecha {isLoanList ? 'Préstamo' : 'y Hora'}</th>
                  {isLoanList ? <th>Acciones</th> : <th>Ver Detalles</th>}
                </tr>
              </thead>
              <tbody>
                {paginatedItems.map(item => {
                  if (isLoanList) {
                    const loan = item as Loan;
                    return (
                      <React.Fragment key={loan.id}>
                        <tr
                          className={`sales-table-row ${expandedItemId === loan.id ? 'expanded' : ''}`}
                          onClick={() => handleToggleExpandItem(loan.id)}
                          style={{ cursor: 'pointer' }}
                        >
                          <td>{loan.id}</td>
                          <td className="sales-table-cell sales-table-cell-total">${loan.monto.toFixed(2)}</td>
                          <td>{loan.descripcion}</td>
                          <td>
                            <span className={`loan-status ${loan.estado === 'pendiente' ? 'pending' : 'paid'}`}>
                              {loan.estado === 'pendiente' ? 'Pendiente' : 'Pagado'}
                            </span>
                          </td>
                          <td className="sales-table-cell sales-table-cell-date">{new Date(loan.fechaPrestamo).toLocaleString()}</td>
                          <td>
                            {loan.estado === 'pendiente' && (
                              <button
                                onClick={(e) => { e.stopPropagation(); markLoanAsPaid(loan.id); }}
                                className="confirm-payment-button"
                              >
                                <CheckCircle size={16} /> Pagar
                              </button>
                            )}
                            {expandedItemId === loan.id ? ' ▲' : ' ▼'}
                          </td>
                        </tr>
                        {expandedItemId === loan.id && (
                          <tr className="sales-detail-row">
                            <td colSpan={colSpanCount}>
                              <div className="sales-expanded-loan-details">
                                <h4>Detalles del Préstamo:</h4>
                                <p><strong>Monto:</strong> ${loan.monto.toFixed(2)}</p>
                                <p><strong>Descripción:</strong> {loan.descripcion || 'Sin descripción detallada.'}</p>
                                <p><strong>Fecha de Préstamo:</strong> {new Date(loan.fechaPrestamo).toLocaleDateString()}</p>
                                <p><strong>Estado:</strong> <span className={`loan-status ${loan.estado === 'pendiente' ? 'pending' : 'paid'}`}>
                                  {loan.estado === 'pendiente' ? 'Pendiente' : 'Pagado'}</span></p>
                                {loan.fechaPago && <p><strong>Fecha de Pago:</strong> {new Date(loan.fechaPago).toLocaleDateString()}</p>}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  } else {
                    const sale = item as Sale;
                    const saleItems = sale.items || [];
                    const saleEstimatedProfit = saleItems.reduce((itemSum, saleItem) => {
                      const product = products.find(p => p.id === saleItem.idProducto);
                      const itemProfit = (saleItem.precioEnVenta - (product ? product.costo || 0 : 0)) * saleItem.cantidad;
                      return itemSum + itemProfit;
                    }, 0);
                    return (
                      <React.Fragment key={sale.id}>
                        <tr
                          className={`sales-table-row ${expandedItemId === sale.id ? 'expanded' : ''}`}
                          onClick={() => handleToggleExpandItem(sale.id)}
                          style={{ cursor: 'pointer' }}
                        >
                          <td>{sale.id}</td>
                          <td className="sales-table-cell sales-table-cell-total">
                            ${typeof sale.montoTotal === 'number' && !isNaN(sale.montoTotal)
                              ? sale.montoTotal.toFixed(2)
                              : '0.00'
                            }
                          </td>
                          <td className="sales-table-cell sales-table-cell-earnings">
                            ${saleEstimatedProfit.toFixed(2)}
                          </td>
                          <td className="sales-table-cell sales-table-cell-date">
                            {new Date(sale.fechaVenta).toLocaleString()}
                          </td>
                          <td>
                            {expandedItemId === sale.id ? '▲ Ocultar' : '▼ Ver Productos'}
                          </td>
                        </tr>
                        {expandedItemId === sale.id && (
                          <tr className="sales-detail-row">
                            <td colSpan={colSpanCount}>
                              <div className="sales-expanded-products">
                                <h4>Productos Vendidos:</h4>
                                {saleItems.length > 0 ? (
                                  <ul>
                                    {saleItems.map((saleItem, index) => {
                                      const product = products.find(p => p.id === saleItem.idProducto);
                                      const productName = product?.nombre || saleItem.nombreProducto || 'Producto Desconocido';
                                      const productImage = product?.imagen || saleItem.imagenProducto;
                                      
                                      return (
                                        <li key={`${sale.id}-${saleItem.idProducto}-${index}`}>
                                          {productImage && (
                                            <img 
                                              src={productImage} 
                                              alt={productName}
                                              className="product-image-thumbnail"
                                            />
                                          )}
                                          <div className="product-details">
                                            <span className="product-name">{productName}</span>
                                            <span className="product-quantity">({saleItem.cantidad} unidades)</span>
                                            <span className="product-price">${saleItem.precioEnVenta.toFixed(2)} c/u</span>
                                            {product && (
                                              <span className="product-cost-info">
                                                (Costo: ${product.costo?.toFixed(2) || '0.00'})
                                              </span>
                                            )}
                                            <span className="product-total">
                                              Total: ${saleItem.totalItem.toFixed(2)}
                                            </span>
                                          </div>
                                        </li>
                                      );
                                    })}
                                  </ul>
                                ) : (
                                  <p>No hay productos detallados para esta venta.</p>
                                )}
                                <div className="sale-summary">
                                  <p><strong>Total Venta:</strong> ${sale.montoTotal.toFixed(2)}</p>
                                  <p><strong>Ganancia Estimada:</strong> ${saleEstimatedProfit.toFixed(2)}</p>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  }
                })}
              </tbody>
            </table>
          </div>
          {renderPaginationControls(list.length, currentPage, setCurrentPage)}
        </>
      )}
    </div>
  );
};

export default SalesLoanList;