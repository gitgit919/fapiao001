const app = getApp();

Page({
  data: {
    invoiceList: [],
    filteredList: [],
    weeklyTotal: 0,
    monthlyTotal: 0,
    showFilter: false,
    filterType: 'all',
    filterItem: '',
    minAmount: '',
    maxAmount: '',
    startDate: '',
    endDate: '',
    currentTab: 'all'
  },

  onLoad() {
    this.loadData();
  },

  onShow() {
    this.loadData();
  },

  loadData() {
    const appData = app.globalData;
    this.setData({
      invoiceList: appData.invoiceList,
      filteredList: appData.invoiceList,
      weeklyTotal: appData.weeklyTotal,
      monthlyTotal: appData.monthlyTotal
    });
  },

  onAddInvoice() {
    wx.navigateTo({
      url: '/pages/recognize/index'
    });
  },

  onViewDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/pages/detail/index?id=${id}`
    });
  },

  onDeleteInvoice(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条发票记录吗？',
      success: (res) => {
        if (res.confirm) {
          app.deleteInvoice(id);
          this.loadData();
          wx.showToast({
            title: '删除成功',
            icon: 'success'
          });
        }
      }
    });
  },

  onOpenFilter() {
    this.setData({
      showFilter: true
    });
  },

  onCloseFilter() {
    this.setData({
      showFilter: false
    });
  },

  onFilterTypeChange(e) {
    this.setData({
      filterType: e.detail.value
    });
  },

  onFilterItemInput(e) {
    this.setData({
      filterItem: e.detail.value
    });
  },

  onMinAmountInput(e) {
    this.setData({
      minAmount: e.detail.value
    });
  },

  onMaxAmountInput(e) {
    this.setData({
      maxAmount: e.detail.value
    });
  },

  onStartDateInput(e) {
    this.setData({
      startDate: e.detail.value
    });
  },

  onEndDateInput(e) {
    this.setData({
      endDate: e.detail.value
    });
  },

  onApplyFilter() {
    const { invoiceList, filterType, filterItem, minAmount, maxAmount, startDate, endDate } = this.data;
    let filtered = [...invoiceList];

    if (filterType === 'detail' && filterItem) {
      filtered = filtered.filter(item => item.details && item.details.includes(filterItem));
    }

    if (minAmount) {
      filtered = filtered.filter(item => parseFloat(item.amount) >= parseFloat(minAmount));
    }

    if (maxAmount) {
      filtered = filtered.filter(item => parseFloat(item.amount) <= parseFloat(maxAmount));
    }

    if (startDate) {
      filtered = filtered.filter(item => item.date >= startDate);
    }

    if (endDate) {
      filtered = filtered.filter(item => item.date <= endDate);
    }

    this.setData({
      filteredList: filtered,
      showFilter: false
    });
  },

  onClearFilter() {
    this.setData({
      filterItem: '',
      minAmount: '',
      maxAmount: '',
      startDate: '',
      endDate: '',
      filteredList: this.data.invoiceList
    });
  },

  onExportExcel() {
    if (this.data.filteredList.length === 0) {
      wx.showToast({
        title: '暂无数据可导出',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({
      title: '正在导出...'
    });

    const filteredList = this.data.currentTab === 'weekly' 
      ? this.data.filteredList.filter(item => this.isThisWeek(new Date(item.date)))
      : this.data.currentTab === 'monthly'
      ? this.data.filteredList.filter(item => this.isThisMonth(new Date(item.date)))
      : this.data.filteredList;

    const exportData = filteredList.map((item, index) => ({
      '序号': index + 1,
      '发票抬头': item.title || '',
      '发票金额': item.amount || '',
      '开票日期': item.date || '',
      '发票明细': item.details || '',
      '创建时间': item.createTime ? item.createTime.split('T')[0] : ''
    }));

    const header = ['序号', '发票抬头', '发票金额', '开票日期', '发票明细', '创建时间'];
    const sheetData = [header, ...exportData.map(item => Object.values(item))];

    const ws = this.generateWorksheet(sheetData);
    const wb = { SheetNames: ['发票列表'], Sheets: { '发票列表': ws } };

    const wbout = this.s2ab(XLSX.write(wb, { bookType: 'xlsx', type: 'array' }));

    const fileName = `发票列表_${new Date().toISOString().split('T')[0]}.xlsx`;
    const filePath = `${wx.env.USER_DATA_PATH}/${fileName}`;

    const fs = wx.getFileSystemManager();
    fs.writeFile({
      filePath: filePath,
      data: wbout,
      encoding: 'binary',
      success: () => {
        wx.hideLoading();
        wx.showModal({
          title: '导出成功',
          content: `文件已保存到: ${fileName}`,
          showCancel: false
        });
      },
      fail: (err) => {
        wx.hideLoading();
        wx.showToast({
          title: '导出失败',
          icon: 'none'
        });
        console.error('导出失败:', err);
      }
    });
  },

  generateWorksheet(data) {
    const ws = {};
    const range = { s: { c: 0, r: 0 }, e: { c: data[0].length - 1, r: data.length - 1 } };

    data.forEach((row, i) => {
      row.forEach((cell, j) => {
        const cellRef = this.encodeCell({ c: j, r: i });
        ws[cellRef] = { v: cell, t: 's' };
      });
    });

    ws['!ref'] = this.encodeRange(range);
    return ws;
  },

  encodeCell(cell) {
    return this.stringifyCell(cell);
  },

  stringifyCell(cell) {
    const col = String.fromCharCode(65 + cell.c);
    const row = cell.r + 1;
    return col + row;
  },

  encodeRange(range) {
    return `${this.stringifyCell(range.s)}:${this.stringifyCell(range.e)}`;
  },

  s2ab(s) {
    const buffer = new ArrayBuffer(s.length);
    const view = new Uint8Array(buffer);
    for (let i = 0; i < s.length; i++) {
      view[i] = s.charCodeAt(i) & 0xFF;
    }
    return buffer;
  },

  isThisWeek(date) {
    const now = new Date();
    const weekStart = this.getWeekStart(now);
    return date >= weekStart;
  },

  isThisMonth(date) {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    return date >= monthStart;
  },

  getWeekStart(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  },

  onTabChange(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({ currentTab: tab });

    if (tab === 'weekly') {
      const weekStart = this.getWeekStart(new Date());
      const weeklyList = this.data.invoiceList.filter(item => new Date(item.date) >= weekStart);
      this.setData({ filteredList: weeklyList });
    } else if (tab === 'monthly') {
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const monthlyList = this.data.invoiceList.filter(item => new Date(item.date) >= monthStart);
      this.setData({ filteredList: monthlyList });
    } else {
      this.setData({ filteredList: this.data.invoiceList });
    }
  },

  onShareAppMessage() {
    return {
      title: '发票管理小程序',
      path: '/pages/index/index'
    };
  }
});