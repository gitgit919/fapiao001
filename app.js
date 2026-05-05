App({
  globalData: {
    invoiceList: [],
    weeklyTotal: 0,
    monthlyTotal: 0
  },
  onLaunch() {
    this.loadInvoiceData();
    this.calculateStatistics();
  },
  loadInvoiceData() {
    const list = wx.getStorageSync('invoiceList');
    if (list) {
      this.globalData.invoiceList = list;
    }
  },
  saveInvoiceData() {
    wx.setStorageSync('invoiceList', this.globalData.invoiceList);
  },
  addInvoice(invoice) {
    invoice.id = Date.now();
    invoice.createTime = new Date().toISOString();
    this.globalData.invoiceList.unshift(invoice);
    this.saveInvoiceData();
    this.calculateStatistics();
  },
  deleteInvoice(id) {
    this.globalData.invoiceList = this.globalData.invoiceList.filter(item => item.id !== id);
    this.saveInvoiceData();
    this.calculateStatistics();
  },
  calculateStatistics() {
    const now = new Date();
    const currentWeekStart = this.getWeekStart(now);
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    let weeklyTotal = 0;
    let monthlyTotal = 0;

    this.globalData.invoiceList.forEach(invoice => {
      const invoiceDate = new Date(invoice.date);
      if (invoiceDate >= currentWeekStart) {
        weeklyTotal += parseFloat(invoice.amount) || 0;
      }
      if (invoiceDate >= currentMonthStart) {
        monthlyTotal += parseFloat(invoice.amount) || 0;
      }
    });

    this.globalData.weeklyTotal = weeklyTotal;
    this.globalData.monthlyTotal = monthlyTotal;
  },
  getWeekStart(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  },
  getWeeklyAndMonthlyData() {
    const now = new Date();
    const currentWeekStart = this.getWeekStart(now);
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const weeklyInvoices = this.globalData.invoiceList.filter(invoice => {
      return new Date(invoice.date) >= currentWeekStart;
    });

    const monthlyInvoices = this.globalData.invoiceList.filter(invoice => {
      return new Date(invoice.date) >= currentMonthStart;
    });

    return {
      weeklyInvoices,
      monthlyInvoices,
      weeklyTotal: this.globalData.weeklyTotal,
      monthlyTotal: this.globalData.monthlyTotal
    };
  }
})