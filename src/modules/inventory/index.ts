// Public API of the inventory module (admin): ready-made stock, made-to-order availability and materials.
export { getMaterials, getStock, getStockAlerts } from './services/inventory.service';
export { StockManager } from './components/stock-manager';
export { MaterialRegister } from './components/material-register';
