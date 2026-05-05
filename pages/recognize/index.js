const app = getApp();

Page({
  data: {
    tempFilePath: '',
    imagePath: '',
    ocrResult: null,
    title: '',
    amount: '',
    date: '',
    details: '',
    remark: '',
    showEdit: false
  },

  onLoad() {
  },

  onChooseImage() {
    wx.chooseImage({
      count: 1,
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({
          tempFilePath: res.tempFilePaths[0]
        });
        this.recognizeImage(res.tempFilePaths[0]);
      }
    });
  },

  onChooseFile() {
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['jpg', 'jpeg', 'png', 'pdf'],
      success: (res) => {
        const filePath = res.tempFiles[0].path;
        const fileType = res.tempFiles[0].name.split('.').pop().toLowerCase();

        if (fileType === 'pdf') {
          this.processPdf(filePath);
        } else {
          this.setData({
            tempFilePath: filePath
          });
          this.recognizeImage(filePath);
        }
      },
      fail: (err) => {
        wx.showToast({
          title: '选择文件失败',
          icon: 'none'
        });
      }
    });
  },

  onTakePhoto() {
    wx.chooseImage({
      count: 1,
      sourceType: ['camera'],
      success: (res) => {
        this.setData({
          tempFilePath: res.tempFilePaths[0]
        });
        this.recognizeImage(res.tempFilePaths[0]);
      }
    });
  },

  processPdf(filePath) {
    wx.showLoading({
      title: '正在处理PDF...'
    });

    wx.showToast({
      title: 'PDF处理功能需要云开发支持',
      icon: 'none',
      duration: 3000
    });

    wx.hideLoading();
  },

  recognizeImage(filePath) {
    wx.showLoading({
      title: '正在识别发票...'
    });

    wx.serviceMarket.invokeService({
      service: 'ocr',
      api: 'OcrAllPrecise',
      data: {
        img_url: filePath
      }
    }).then(res => {
      wx.hideLoading();

      if (res.data && res.data.items) {
        const items = res.data.items;
        const result = this.parseOcrResult(items);
        this.setData({
          ocrResult: result,
          title: result.title,
          amount: result.amount,
          date: result.date,
          details: result.details,
          showEdit: true
        });
      } else {
        wx.showToast({
          title: '未识别到发票信息',
          icon: 'none'
        });
      }
    }).catch(err => {
      wx.hideLoading();
      console.error('OCR识别失败:', err);

      wx.showModal({
        title: '提示',
        content: 'OCR识别需要开通微信云开发服务。是否手动录入发票信息？',
        success: (res) => {
          if (res.confirm) {
            this.setData({
              showEdit: true
            });
          }
        }
      });
    });
  },

  parseOcrResult(items) {
    const text = items.map(item => item.text).join('\n');

    let title = '';
    let amount = '';
    let date = '';
    let details = '';

    const titleMatch = text.match(/(?:名称|name|抬头)[：:]\s*([^\n]+)/i);
    if (titleMatch) {
      title = titleMatch[1].trim();
    } else {
      const lines = text.split('\n');
      for (let i = 0; i < Math.min(3, lines.length); i++) {
        if (!lines[i].match(/\d{11,}/) && !lines[i].match(/^[¥$]/)) {
          title = lines[i].trim();
          break;
        }
      }
    }

    const amountMatch = text.match(/(?:金额|总额|sum|amount)[：:]?\s*[¥$]?\s*([\d,]+\.?\d*)/i);
    if (amountMatch) {
      amount = amountMatch[1].replace(/,/g, '');
    } else {
      const amounts = text.match(/[¥$]\s*([\d,]+\.?\d{2})/g);
      if (amounts && amounts.length > 0) {
        const lastAmount = amounts[amounts.length - 1];
        amount = lastAmount.replace(/[¥$,]/g, '');
      }
    }

    const dateMatch = text.match(/(\d{4}[年\-/]\d{1,2}[月\-/]\d{1,2}[日]?)/);
    if (dateMatch) {
      date = dateMatch[1].replace(/[年月日]/g, '-').replace(/-$/, '');
    }

    const detailLines = [];
    let inDetailSection = false;
    items.forEach((item, index) => {
      const text = item.text;

      if (text.match(/明细|项目|货物|商品|items?/i)) {
        inDetailSection = true;
        return;
      }

      if (text.match(/税额|税率|合计|总额|sum/i)) {
        inDetailSection = false;
        return;
      }

      if (inDetailSection && text.length > 3) {
        detailLines.push(text);
      }
    });

    if (detailLines.length > 0) {
      details = detailLines.join('\n');
    } else {
      const lines = text.split('\n').filter(line => {
        return line.length > 5 &&
               !line.match(/^\d{11,}$/) &&
               !line.match(/^[¥$]\s*[\d,]+\.\d{2}$/);
      });

      const startIndex = lines.findIndex(line =>
        line.match(/(?:名称|抬头|name|title)/i) ||
        line.match(/\d{4}[年\-/]\d{1,2}[月\-/]\d{1,2}/)
      );

      if (startIndex >= 0) {
        details = lines.slice(startIndex + 1, startIndex + 10).join('\n');
      }
    }

    return { title, amount, date, details, rawText: text };
  },

  onTitleInput(e) {
    this.setData({
      title: e.detail.value
    });
  },

  onAmountInput(e) {
    this.setData({
      amount: e.detail.value
    });
  },

  onDateInput(e) {
    this.setData({
      date: e.detail.value
    });
  },

  onDetailsInput(e) {
    this.setData({
      details: e.detail.value
    });
  },

  onRemarkInput(e) {
    this.setData({
      remark: e.detail.value
    });
  },

  onSave() {
    const { title, amount, date, details, remark } = this.data;

    if (!title && !amount && !details && !remark) {
      wx.showToast({
        title: '请至少填写一项信息',
        icon: 'none'
      });
      return;
    }

    const invoice = {
      title: title || '未填写',
      amount: amount || '0',
      date: date || this.formatDate(new Date()),
      details: details || '',
      remark: remark || ''
    };

    app.addInvoice(invoice);

    wx.showToast({
      title: '保存成功',
      icon: 'success'
    });

    setTimeout(() => {
      wx.navigateBack();
    }, 1500);
  },

  formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  onCancel() {
    wx.navigateBack();
  }
});