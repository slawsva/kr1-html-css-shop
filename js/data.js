// ПР 15: строка, числа, логическое значение и объект товара.
const practiceProduct = {
  name: 'StudyBook 14',
  price: 59990,
  discountPercent: 10,
  inStock: true,
  quantity: 3,
  category: 'Ноутбуки',
};

function formatPrice(price) {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency', currency: 'RUB', maximumFractionDigits: 0,
  }).format(price);
}

function calculateDiscount(price, percent) {
  if (!Number.isFinite(price) || price < 0 || !Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new RangeError('Цена должна быть неотрицательной, скидка — от 0 до 100.');
  }
  return Math.round(price * (100 - percent)) / 100;
}

function getProductStatus(product) {
  if (!product.inStock || product.quantity <= 0) return 'Нет в наличии';
  return product.quantity < 5 ? 'Осталось мало' : 'В наличии';
}

function getShortDescription(product) {
  return `${product.category}: ${product.name}. ${getProductStatus(product)}.`;
}
