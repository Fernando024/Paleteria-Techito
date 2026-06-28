// server.js
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const multer = require('multer'); // Importa multer
const path = require('path');     // Importa path para manejar rutas de archivos
const fs = require('fs');         // Importa fs para operaciones de sistema de archivos

const app = express();
const port = 5000;

// Configura la conexión a tu base de datos MariaDB
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '1234',
    database: 'techito_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

app.use(cors());
// Middleware para parsear JSON y URL-encoded bodies.
// Lo habilitamos globalmente, excepto donde Multer tome el control.
// Asegúrate de que las rutas que usan Multer no usen express.json() ANTES de upload.single().
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));


// Sirve imágenes estáticas desde la carpeta 'public/imagenes/productos'
// Asegúrate de que esta carpeta exista
const imagesDir = path.join(__dirname, 'public', 'imagenes', 'productos');
if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir, { recursive: true });
}
app.use('/imagenes/productos', express.static(imagesDir));


// --- Configuración de Multer para la carga de imágenes ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, imagesDir); // Directorio donde se guardarán las imágenes
    },
    filename: (req, file, cb) => {
        // Usa el nombre original del archivo para mayor simplicidad,
        // pero considera añadir un timestamp o UUID para evitar colisiones en producción.
        cb(null, file.originalname);
    }
});

// Filtro para aceptar solo imágenes
const fileFilter = (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
        cb(null, true);
    } else {
        cb(new Error('Solo se permiten archivos de imagen!'), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: { fileSize: 10 * 1024 * 1024 } // Límite de 10MB por archivo
});


// --- Rutas para PRODUCTOS ---

// GET /api/productos - Obtener todos los productos
app.get('/api/productos', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM productos ORDER BY id ASC');
        res.json(rows);
    } catch (err) {
        console.error('Error al obtener productos:', err);
        res.status(500).json({ error: 'Error interno del servidor al obtener productos' });
    }
});

// POST /api/productos - Crear un nuevo producto (con carga de imagen)
app.post('/api/productos', upload.single('imageFile'), async (req, res) => {
    const { nombre, precio, costo, categoria, stock } = req.body;
    let imagen = req.body.imagen;

    if (req.file) {
        imagen = req.file.filename;
    }

    if (!nombre || !precio || !categoria || !stock) {
        return res.status(400).json({ message: 'Faltan campos obligatorios: nombre, precio, categoria, stock' });
    }

    try {
        const [result] = await pool.query(
            'INSERT INTO productos (nombre, precio, costo, categoria, imagen, stock, fechaCreacion, fechaActualizacion) VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())',
            [nombre, precio, costo || null, categoria, imagen || null, stock]
        );
        const [newProductRows] = await pool.query('SELECT * FROM productos WHERE id = ?', [result.insertId]);
        res.status(201).json(newProductRows[0]);
    } catch (err) {
        console.error('Error al crear producto:', err);
        res.status(500).json({ error: 'Error interno del servidor al crear producto' });
    }
});

// PUT /api/productos/:id - Actualizar un producto existente (ahora con carga de imagen)
app.put('/api/productos/:id', upload.single('imageFile'), async (req, res) => {
    const { id } = req.params;
    const { nombre, precio, costo, categoria, stock } = req.body;
    let imagen = req.body.imagen; // Toma la imagen del cuerpo si no se sube una nueva

    if (req.file) { // Si se subió un nuevo archivo, actualiza la propiedad 'imagen'
        imagen = req.file.filename;
    }

    if (!nombre || !precio || !categoria || !stock) {
        return res.status(400).json({ message: 'Faltan campos obligatorios para actualizar: nombre, precio, categoria, stock' });
    }

    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        // Si se subió una nueva imagen, primero busca la imagen anterior para eliminarla
        if (req.file) {
            const [oldImageRows] = await connection.query('SELECT imagen FROM productos WHERE id = ?', [id]);
            const oldImageName = oldImageRows[0]?.imagen;

            if (oldImageName && oldImageName !== 'sinImagen.jpg') {
                const oldImagePath = path.join(imagesDir, oldImageName);
                if (fs.existsSync(oldImagePath)) {
                    fs.unlink(oldImagePath, (err) => {
                        if (err) console.error('Error al eliminar imagen antigua:', oldImagePath, err);
                    });
                }
            }
        }

        const [result] = await connection.query(
            'UPDATE productos SET nombre = ?, precio = ?, costo = ?, categoria = ?, imagen = ?, stock = ?, fechaActualizacion = NOW() WHERE id = ?',
            [nombre, precio, costo || null, categoria, imagen || null, stock, id]
        );

        if (result.affectedRows === 0) {
            await connection.rollback();
            return res.status(404).json({ message: 'Producto no encontrado' });
        }

        await connection.commit();
        const [updatedProductRows] = await pool.query('SELECT * FROM productos WHERE id = ?', [id]);
        res.json(updatedProductRows[0]);
    } catch (err) {
        if (connection) {
            await connection.rollback();
        }
        console.error('Error al actualizar producto:', err);
        if (err instanceof multer.MulterError) {
            return res.status(500).json({ error: `Error de carga de archivo: ${err.message}` });
        }
        res.status(500).json({ error: 'Error interno del servidor al actualizar producto' });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});

// DELETE /api/productos/:id - Eliminar un producto
app.delete('/api/productos/:id', async (req, res) => {
    const { id } = req.params;
    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [imageRows] = await connection.query('SELECT imagen FROM productos WHERE id = ?', [id]);
        const imageName = imageRows[0]?.imagen;

        const [result] = await connection.query('DELETE FROM productos WHERE id = ?', [id]);
        if (result.affectedRows === 0) {
            await connection.rollback();
            return res.status(404).json({ message: 'Producto no encontrado' });
        }

        if (imageName && imageName !== 'sinImagen.jpg') {
            const imagePath = path.join(imagesDir, imageName);
            if (fs.existsSync(imagePath)) {
                fs.unlink(imagePath, (err) => {
                    if (err) console.error('Error al eliminar archivo de imagen:', imagePath, err);
                });
            }
        }
        // Enviar una respuesta con el mensaje de eliminación
        await connection.commit();
        res.json({ message: 'Producto y su imagen (si existía) eliminados' });
    } catch (err) {
        if (connection) {
            await connection.rollback();
        }
        console.error('Error al eliminar producto:', err);
        res.status(500).json({ error: 'Error interno del servidor al eliminar producto' });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});


// --- Rutas para VENTAS y DETALLES DE VENTA ---

// GET /api/ventas - Obtener todas las ventas (general)
app.get('/api/ventas', async (req, res) => {
    try {
        const [ventas] = await pool.query('SELECT * FROM ventas ORDER BY fechaVenta DESC');

        const ventaIds = ventas.map(v => v.id);
        let detalles = [];
        if (ventaIds.length > 0) {
            const placeholders = ventaIds.map(() => '?').join(',');
            const [detallesRows] = await pool.query(
                `SELECT dv.*, p.nombre as nombreProducto, p.categoria as categoriaProducto, p.imagen as imagenProducto
           FROM detallesVentas dv
           JOIN productos p ON dv.idProducto = p.id
           WHERE dv.idVenta IN (${placeholders})
           ORDER BY dv.idVenta, dv.id`
                , ventaIds);
            detalles = detallesRows;
        }

        const detallesPorVenta = detalles.reduce((acc, detalle) => {
            if (!acc[detalle.idVenta]) acc[detalle.idVenta] = [];
            acc[detalle.idVenta].push(detalle);
            return acc;
        }, {});

        const ventasConDetalles = ventas.map(venta => ({
            ...venta,
            items: detallesPorVenta[venta.id] || []
        }));

        res.json(ventasConDetalles);

    } catch (err) {
        console.error('Error al obtener ventas con detalles:', err);
        res.status(500).json({ error: 'Error interno del servidor al obtener ventas' });
    }
});


// GET /api/ventas/:id/detalles - Obtener los detalles de una venta específica
app.get('/api/ventas/:id/detalles', async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await pool.query(`
        SELECT
        dv.*,
        p.nombre as nombreProducto,
        p.categoria as categoriaProducto,
        p.imagen as imagenProducto
        FROM detallesVentas dv
        JOIN productos p ON dv.idProducto = p.id
        WHERE dv.idVenta = ?
        ORDER BY dv.id ASC
        `, [id]);
        res.json(rows);
    } catch (err) {
        console.error('Error al obtener detalles de venta:', err);
        res.status(500).json({ error: 'Error interno del servidor al obtener detalles de venta' });
    }
});

app.post('/api/ventas', async (req, res) => {
    const { carrito } = req.body;

    if (!carrito || carrito.length === 0) {
        return res.status(400).json({ message: 'El carrito de venta está vacío.' });
    }

    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        let totalVenta = 0;
        const detallesParaInsertar = [];

        for (const item of carrito) {
            if (typeof item.idProducto !== 'number' || item.idProducto <= 0 ||
                typeof item.cantidad !== 'number' || item.cantidad <= 0) {
                await connection.rollback();
                return res.status(400).json({ message: 'Datos de producto o cantidad inválidos en el carrito.' });
            }

            const [productRows] = await connection.query('SELECT id, nombre, stock, precio, costo FROM productos WHERE id = ?', [item.idProducto]);
            const producto = productRows[0];

            if (!producto) {
                await connection.rollback();
                return res.status(404).json({ message: `Producto con ID ${item.idProducto} no encontrado en la base de datos.` });
            }

            if (producto.stock < item.cantidad) {
                await connection.rollback();
                return res.status(400).json({ message: `Stock insuficiente para el producto '${producto.nombre}'. Stock disponible: ${producto.stock}. Cantidad solicitada: ${item.cantidad}.` });
            }

            const precioUnitarioReal = parseFloat(producto.precio);
            if (isNaN(precioUnitarioReal)) {
                await connection.rollback();
                return res.status(500).json({ message: `Error: El precio del producto '${producto.nombre}' en la base de datos no es un número válido.` });
            }

            const totalItem = item.cantidad * precioUnitarioReal;
            totalVenta += totalItem;

            detallesParaInsertar.push({
                idProducto: producto.id,
                cantidad: item.cantidad,
                precioEnVenta: precioUnitarioReal,
                totalItem: totalItem
            });
        }

        if (isNaN(totalVenta)) {
            await connection.rollback();
            return res.status(500).json({ message: 'Error interno: El cálculo del total de la venta resultó en un valor no numérico.' });
        }

        const [ventaResult] = await connection.query(
            'INSERT INTO ventas (fechaVenta, montoTotal, fechaCreacion, fechaActualizacion) VALUES (NOW(), ?, NOW(), NOW())',
            [totalVenta]
        );
        const idVentaGenerado = ventaResult.insertId;

        for (const detalle of detallesParaInsertar) {
            await connection.query(
                'INSERT INTO detallesVentas (idVenta, idProducto, cantidad, precioEnVenta, totalItem) VALUES (?, ?, ?, ?, ?)',
                [idVentaGenerado, detalle.idProducto, detalle.cantidad, detalle.precioEnVenta, detalle.totalItem]
            );

            await connection.query(
                'UPDATE productos SET stock = stock - ?, fechaActualizacion = NOW() WHERE id = ?',
                [detalle.cantidad, detalle.idProducto]
            );
        }

        await connection.commit();
        const [nuevaVentaRows] = await pool.query('SELECT * FROM ventas WHERE id = ?', [idVentaGenerado]);
        res.status(201).json({ message: 'Venta registrada con éxito', venta: nuevaVentaRows[0], idVenta: idVentaGenerado });

    } catch (err) {
        if (connection) {
            await connection.rollback();
        }
        console.error('Error al registrar la venta:', err);
        res.status(500).json({ error: 'Error interno del servidor al registrar la venta.' });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});

// --- NUEVAS RUTAS PARA PRÉSTAMOS (IMPLEMENTADAS CON BASE DE DATOS) ---

// GET /api/prestamos - Obtener todos los préstamos
app.get('/api/prestamos', async (req, res) => {
    try {
        const [prestamos] = await pool.query('SELECT * FROM prestamos ORDER BY fechaPrestamo DESC');

        // Opcional: Si tienes una tabla de 'detallesPrestamo', puedes unirlos aquí
        // similar a cómo lo haces con las ventas y detallesVentas.
        // Esto es útil si quieres saber qué productos específicos componen un préstamo.
        const prestamoIds = prestamos.map(p => p.id);
        let detallesPrestamo = [];
        if (prestamoIds.length > 0) {
            const placeholders = prestamoIds.map(() => '?').join(',');
            const [detallesRows] = await pool.query(
                `SELECT dp.*, p.nombre as nombreProducto, p.categoria as categoriaProducto, p.imagen as imagenProducto
                 FROM detallesPrestamo dp
                 JOIN productos p ON dp.idProducto = p.id
                 WHERE dp.idPrestamo IN (${placeholders})
                 ORDER BY dp.idPrestamo, dp.id`
                , prestamoIds);
            detallesPrestamo = detallesRows;
        }

        const detallesPorPrestamo = detallesPrestamo.reduce((acc, detalle) => {
            if (!acc[detalle.idPrestamo]) acc[detalle.idPrestamo] = [];
            acc[detalle.idPrestamo].push(detalle);
            return acc;
        }, {});

        const prestamosConDetalles = prestamos.map(prestamo => ({
            ...prestamo,
            productosPrestados: detallesPorPrestamo[prestamo.id] || [] // Renombrado a productosPrestados para mayor claridad
        }));

        res.json(prestamosConDetalles);
    } catch (err) {
        console.error('Error al obtener préstamos:', err);
        res.status(500).json({ error: 'Error interno del servidor al obtener préstamos' });
    }
});

// POST /api/prestamos - Crear un nuevo préstamo y descontar stock
app.post('/api/prestamos', async (req, res) => {
    // Aquí esperamos 'productos' del frontend, que es un arreglo de { idProducto, cantidad }
    const { monto, descripcion, productos } = req.body;

    if (!monto || !descripcion || !productos || productos.length === 0) {
        return res.status(400).json({ message: 'Faltan campos obligatorios: monto, descripción, o el arreglo de productos está vacío.' });
    }

    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        // Validar stock y preparar detalles antes de insertar
        for (const item of productos) {
            if (typeof item.idProducto !== 'number' || item.idProducto <= 0 ||
                typeof item.cantidad !== 'number' || item.cantidad <= 0) {
                await connection.rollback();
                return res.status(400).json({ message: 'Datos de producto o cantidad inválidos en la lista de productos del préstamo.' });
            }

            const [productRows] = await connection.query('SELECT id, nombre, stock FROM productos WHERE id = ?', [item.idProducto]);
            const producto = productRows[0];

            if (!producto) {
                await connection.rollback();
                return res.status(404).json({ message: `Producto con ID ${item.idProducto} no encontrado en la base de datos para el préstamo.` });
            }

            if (producto.stock < item.cantidad) {
                await connection.rollback();
                return res.status(400).json({ message: `Stock insuficiente para el producto '${producto.nombre}' en préstamo. Stock disponible: ${producto.stock}. Cantidad solicitada: ${item.cantidad}.` });
            }
        }

        // Insertar el nuevo préstamo en la tabla 'prestamos'
        const [loanResult] = await connection.query(
            'INSERT INTO prestamos (fechaPrestamo, monto, descripcion, estado, fechaCreacion, fechaActualizacion) VALUES (NOW(), ?, ?, ?, NOW(), NOW())',
            [monto, descripcion, 'pendiente'] // Los préstamos siempre inician como 'pendiente'
        );
        const newLoanId = loanResult.insertId;

        // Descontar stock y registrar los detalles del préstamo
        for (const item of productos) {
            // Actualizar stock del producto
            await connection.query(
                'UPDATE productos SET stock = stock - ?, fechaActualizacion = NOW() WHERE id = ?',
                [item.cantidad, item.idProducto]
            );

            // Opcional pero recomendado: Insertar en una tabla de detallesPrestamo
            // Esto permite saber qué productos específicos fueron parte de este préstamo
            await connection.query(
                'INSERT INTO detallesPrestamo (idPrestamo, idProducto, cantidad, precioEnPrestamo) VALUES (?, ?, ?, ?)',
                [newLoanId, item.idProducto, item.cantidad, item.precioEnVenta || 0] // Asegúrate de enviar precioEnVenta desde el frontend si lo necesitas
            );
        }

        await connection.commit();
        const [newLoanRows] = await pool.query('SELECT * FROM prestamos WHERE id = ?', [newLoanId]);
        res.status(201).json(newLoanRows[0]);
    } catch (err) {
        if (connection) {
            await connection.rollback();
        }
        console.error('Error al crear préstamo y actualizar stock:', err);
        res.status(500).json({ error: 'Error interno del servidor al crear préstamo.' });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});

// PUT /api/prestamos/:id/pagar - Marcar un préstamo como pagado
app.put('/api/prestamos/:id/pagar', async (req, res) => {
    const { id } = req.params;
    let connection;
    try {
        connection = await pool.getConnection();
        await connection.beginTransaction();

        const [result] = await connection.query(
            'UPDATE prestamos SET estado = ?, fechaPago = NOW(), fechaActualizacion = NOW() WHERE id = ?',
            ['pagado', id]
        );

        if (result.affectedRows === 0) {
            await connection.rollback();
            return res.status(404).json({ message: 'Préstamo no encontrado.' });
        }

        await connection.commit();
        const [updatedLoanRows] = await pool.query('SELECT * FROM prestamos WHERE id = ?', [id]);
        res.json(updatedLoanRows[0]);
    } catch (err) {
        if (connection) {
            await connection.rollback();
        }
        console.error('Error al marcar préstamo como pagado:', err);
        res.status(500).json({ error: 'Error interno del servidor al marcar préstamo como pagado.' });
    } finally {
        if (connection) {
            connection.release();
        }
    }
});


app.listen(port, () => {
    console.log(`Servidor escuchando en http://localhost:${port}`);
});