// En interfaces.ts
export interface Product {
  id: number;
  nombre: string; // Cambiado de 'name'
  precio: number;
  costo: number; 
  categoria: 'paletas' | 'helados' | 'congeladas' | 'catedrales' | 'minis' ;
  imagen: string; // Opcional, cambiado de 'image'
  stock: number;
  preview?: string;
  fechaCreacion?: string; // Opcional, si lo necesitas en el frontend
  fechaActualizacion?: string; // Opcional
}

export interface Sale {
  id: number;
  fechaVenta: string;
  montoTotal: number;
  items: SaleItem[]; 
}

export interface SaleItem { // Nueva interfaz para los detalles de la venta
  id: number;
  idVenta: number;
  idProducto: number;
  cantidad: number;
  precioEnVenta: number;
  totalItem: number;
  nombreProducto?: string;
  categoriaProducto?: string;
  imagenProducto?: string;
}


export interface NewProduct {
  nombre: string;
  precio: number;
  costo?: number;
  categoria: 'paletas' | 'helados' | 'congeladas' | 'catedrales' | 'minis' ;
  imagen: string;
  stock: number;
}

export interface SalesStats {
  dia: number;
  semana: number;
  mes: number;
}

// En interfaces.ts
export interface Loan {
  id: number;
  fechaPrestamo: string; // Fecha en que se realizó el préstamo
  monto: number;
  idVentaAsociada?: number; // Opcional: si el préstamo se asocia a una venta (ej. abono a crédito)
  idProducto?: number; // Opcional: si se presta un producto específico
  descripcion: string; // Breve descripción del préstamo (ej. "Préstamo a cliente X", "Abono de 50 a venta 123")
  estado: string; // Estado del préstamo
  fechaPago?: string; // Fecha en que se pagó (solo si estado es 'pagado')
}

export interface NewLoan {
  monto: number;
  descripcion: string;
  estado: string;
  fechaPago?: undefined;
  fechaCreacion?: string;
  idVentaAsociada?: undefined;
  idProducto?: undefined;
  productos?: { idProducto: number; cantidad: number }[];
}