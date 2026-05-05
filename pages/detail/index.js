const app = getApp();

Page({
  data: {
    invoice: null,
    isEditing: false,
    editTitle: '',
    editAmount: '',
    editDate: '',
    editDetails: '',
    editRemark: ''
  },

  onLoad(options) {
    const id = parseInt(options.id);
    const invoice = app.globalData.invoiceList.find(item => item.id === id);

    if (invoice) {
      this.setData({
        invoice: invoice,
        editTitle: invoice.title,
        editAmount: invoice.amount,
        editDate: invoice.date,
        editDetails: invoice.details,
        editRemark: invoice.remark || ''
      });
    } else {
      wx.showToast({
        title: '发票不存在',
        icon: 'none'
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }
  },

  onEdit() {
    this.setData({
      isEditing: true
    });
  },

  onCancelEdit() {
    const { invoice } = this.data;
    this.setData({
      isEditing: false,
      editTitle: invoice.title,
      editAmount: invoice.amount,
      editDate: invoice.date,
      editDetails: invoice.details,
      editRemark: invoice.remark || ''
    });
  },

  onTitleInput(e) {
    this.setData({
      editTitle: e.detail.value
    });
  },

  onAmountInput(e) {
    this.setData({
      editAmount: e.detail.value
    });
  },

  onDateInput(e) {
    this.setData({
      editDate: e.detail.value
    });
  },

  onDetailsInput(e) {
    this.setData({
      editDetails: e.detail.value
    });
  },

  onRemarkInput(e) {
    this.setData({
      editRemark: e.detail.value
    });
  },

  onSaveEdit() {
    const { invoice, editTitle, editAmount, editDate, editDetails, editRemark } = this.data;

    const index = app.globalData.invoiceList.findIndex(item => item.id === invoice.id);
    if (index !== -1) {
      app.globalData.invoiceList[index] = {
        ...invoice,
        title: editTitle || '未填写',
        amount: editAmount || '0',
        date: editDate || '',
        details: editDetails || '',
        remark: editRemark || ''
      };
      app.saveInvoiceData();
      app.calculateStatistics();

      this.setData({
        invoice: app.globalData.invoiceList[index],
        isEditing: false
      });

      wx.showToast({
        title: '保存成功',
        icon: 'success'
      });
    }
  },

  onDelete() {
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条发票记录吗？',
      success: (res) => {
        if (res.confirm) {
          app.deleteInvoice(this.data.invoice.id);
          wx.showToast({
            title: '删除成功',
            icon: 'success'
          });
          setTimeout(() => {
            wx.navigateBack();
          }, 1500);
        }
      }
    });
  },

  onShareAppMessage() {
    const { invoice } = this.data;
    return {
      title: `发票信息：${invoice.title}`,
      path: `/pages/detail/index?id=${invoice.id}`
    };
  }
});