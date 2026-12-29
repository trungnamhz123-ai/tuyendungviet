import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../core/constants/app_colors.dart';
import '../../core/services/api_service.dart';
import '../../core/services/app_state.dart';
import 'vip_management_screen.dart';

class CheckoutScreen extends StatefulWidget {
  final String packageId;
  final String packageName;
  final int priceVnd;
  final String cycleLabel;

  const CheckoutScreen({
    super.key,
    required this.packageId,
    required this.packageName,
    required this.priceVnd,
    required this.cycleLabel,
  });

  @override
  State<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends State<CheckoutScreen> {
  final _api = ApiService();
  final _appState = AppState();

  String _method = 'vietqr'; // vietqr | momo | zalopay | vnpay | card
  bool _enableVietqr = true;
  bool _enableMomo = true;
  bool _enableZalopay = true;
  bool _enableVnpay = true;
  bool _enableCard = true;
  bool _allowVat = true;
  String _bankName = 'MB Bank';
  String _bankAcc = '0888999686';
  String _bankOwner = 'CONG TY CP TUYEN DUNG VIET';

  final _voucherCtrl = TextEditingController();
  int _discount = 0;
  String? _voucherMsg;

  bool _wantVat = false;
  final _vatCompanyCtrl = TextEditingController();
  final _vatTaxCtrl = TextEditingController();
  final _cardNumCtrl = TextEditingController();
  final _cardExpCtrl = TextEditingController();
  final _cardCvvCtrl = TextEditingController();

  String? _cardError;
  String? _vatError;
  bool _processing = false;

  @override
  void initState() {
    super.initState();
    _loadGatewayConfig();
  }

  Future<void> _loadGatewayConfig() async {
    final gov = await _api.fetchGovernance();
    if (!mounted || gov['success'] != true || gov['data'] == null) return;
    final gw = gov['data']['paymentGatewayConfig'];
    if (gw is Map<String, dynamic>) {
      setState(() {
        _enableVietqr = gw['enableVietqr'] != false;
        _enableMomo = gw['enableMomo'] != false;
        _enableZalopay = gw['enableZalopay'] != false;
        _enableVnpay = gw['enableVnpay'] != false;
        _enableCard = gw['enableCard'] != false;
        _allowVat = gw['allowVatInvoice'] != false;
        _bankName = gw['vietqrBankName']?.toString() ?? _bankName;
        _bankAcc = gw['vietqrAccountNo']?.toString() ?? _bankAcc;
        _bankOwner = gw['vietqrAccountName']?.toString() ?? _bankOwner;
      });
    }
  }

  void _applyVoucher() {
    final code = _voucherCtrl.text.trim().toUpperCase();
    if (code == 'TDV50') {
      setState(() {
        _discount = 50000;
        _voucherMsg = 'Áp dụng mã TDV50 giảm 50.000đ';
      });
    } else if (code == 'TDV100') {
      setState(() {
        _discount = 100000;
        _voucherMsg = 'Áp dụng mã TDV100 giảm 100.000đ';
      });
    } else {
      setState(() {
        _discount = 0;
        _voucherMsg = 'Mã giảm giá không hợp lệ (thử TDV50 / TDV100)';
      });
    }
  }

  Future<void> _submitPayment() async {
    setState(() {
      _cardError = null;
      _vatError = null;
    });

    if (_method == 'card' && (_cardNumCtrl.text.trim().length < 12 || _cardExpCtrl.text.trim().isEmpty || _cardCvvCtrl.text.trim().length < 3)) {
      setState(() => _cardError = 'Vui lòng nhập đầy đủ số thẻ, ngày hết hạn và mã CVV.');
      return;
    }
    if (_wantVat && (_vatCompanyCtrl.text.trim().isEmpty || _vatTaxCtrl.text.trim().isEmpty)) {
      setState(() => _vatError = 'Vui lòng nhập Tên công ty/cá nhân và Mã số thuế.');
      return;
    }

    final user = _appState.currentUser;
    if (user == null) return;

    final finalAmount = (widget.priceVnd - _discount).clamp(0, widget.priceVnd);
    setState(() => _processing = true);

    if (_method == 'vnpay' || _method == 'momo' || _method == 'zalopay') {
      await _api.createGatewayOrder(gateway: _method, payload: {
        'packageId': widget.packageId,
        'packageName': widget.packageName,
        'finalPrice': finalAmount,
        'userEmail': user.email,
        'role': user.role,
      });
    }

    final res = await _api.createVipTransaction({
      'userEmail': user.email,
      'userName': user.name,
      'userRole': user.role,
      'packageId': widget.packageId,
      'packageName': widget.packageName,
      'cycleLabel': widget.cycleLabel,
      'amount': finalAmount,
      'paymentMethod': _method,
    });

    if (!mounted) return;
    setState(() => _processing = false);

    if (res['success'] == true) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Thanh toán thành công! Đã kích hoạt gói VIP.'), backgroundColor: AppColors.success),
      );
      Navigator.pushReplacement(context, MaterialPageRoute(builder: (_) => const VipManagementScreen()));
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(res['message']?.toString() ?? 'Thanh toán thất bại'), backgroundColor: AppColors.error),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final fmt = NumberFormat('#,###', 'vi_VN');
    final finalAmount = (widget.priceVnd - _discount).clamp(0, widget.priceVnd);

    return Scaffold(
      appBar: AppBar(title: const Text('Cổng Thanh Toán An Toàn')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(widget.packageName, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                  Text('Chu kỳ: ${widget.cycleLabel}', style: const TextStyle(fontSize: 12, color: AppColors.textSecondaryLight)),
                  const Divider(),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Tổng thanh toán:', style: TextStyle(fontWeight: FontWeight.bold)),
                      Text('${fmt.format(finalAmount)}đ', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: AppColors.primary)),
                    ],
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),
          const Text('Chọn phương thức thanh toán', style: TextStyle(fontWeight: FontWeight.w800)),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              if (_enableVietqr) ChoiceChip(label: const Text('Chuyển khoản VietQR'), selected: _method == 'vietqr', onSelected: (_) => setState(() => _method = 'vietqr')),
              if (_enableMomo) ChoiceChip(label: const Text('Ví MoMo'), selected: _method == 'momo', onSelected: (_) => setState(() => _method = 'momo')),
              if (_enableZalopay) ChoiceChip(label: const Text('ZaloPay'), selected: _method == 'zalopay', onSelected: (_) => setState(() => _method = 'zalopay')),
              if (_enableVnpay) ChoiceChip(label: const Text('VNPAY Sandbox'), selected: _method == 'vnpay', onSelected: (_) => setState(() => _method = 'vnpay')),
              if (_enableCard) ChoiceChip(label: const Text('Thẻ Quốc tế'), selected: _method == 'card', onSelected: (_) => setState(() => _method = 'card')),
            ],
          ),
          const SizedBox(height: 12),

          if (_method == 'vietqr')
            Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Ngân hàng: $_bankName', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                    Text('Số tài khoản: $_bankAcc', style: const TextStyle(fontSize: 13)),
                    Text('Chủ tài khoản: $_bankOwner', style: const TextStyle(fontSize: 13)),
                    const SizedBox(height: 6),
                    const Text('Trạng thái: Chờ đối soát / Kích hoạt tự động trong 1–3 phút.', style: TextStyle(fontSize: 12, color: AppColors.success)),
                  ],
                ),
              ),
            ),

          if (_method == 'card') ...[
            TextField(controller: _cardNumCtrl, decoration: const InputDecoration(labelText: 'Số thẻ Visa/Mastercard')),
            const SizedBox(height: 10),
            Row(
              children: [
                Expanded(child: TextField(controller: _cardExpCtrl, decoration: const InputDecoration(labelText: 'MM/YY'))),
                const SizedBox(width: 10),
                Expanded(child: TextField(controller: _cardCvvCtrl, obscureText: true, decoration: const InputDecoration(labelText: 'CVV'))),
              ],
            ),
            if (_cardError != null) Padding(padding: const EdgeInsets.only(top: 6), child: Text(_cardError!, style: const TextStyle(color: AppColors.error, fontSize: 12))),
          ],

          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(child: TextField(controller: _voucherCtrl, decoration: const InputDecoration(labelText: 'Mã giảm giá (TDV50 / TDV100)'))),
              const SizedBox(width: 8),
              ElevatedButton(onPressed: _applyVoucher, child: const Text('Áp dụng')),
            ],
          ),
          if (_voucherMsg != null) Padding(padding: const EdgeInsets.only(top: 6), child: Text(_voucherMsg!, style: const TextStyle(fontSize: 12, color: AppColors.primary))),

          if (_allowVat) ...[
            const SizedBox(height: 10),
            CheckboxListTile(
              contentPadding: EdgeInsets.zero,
              value: _wantVat,
              onChanged: (v) => setState(() => _wantVat = v ?? false),
              title: const Text('Xuất hóa đơn VAT điện tử', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
            ),
            if (_wantVat) ...[
              TextField(controller: _vatCompanyCtrl, decoration: const InputDecoration(labelText: 'Tên cá nhân / Doanh nghiệp')),
              const SizedBox(height: 8),
              TextField(controller: _vatTaxCtrl, decoration: const InputDecoration(labelText: 'Mã số thuế')),
              if (_vatError != null) Padding(padding: const EdgeInsets.only(top: 6), child: Text(_vatError!, style: const TextStyle(color: AppColors.error, fontSize: 12))),
            ],
          ],

          const SizedBox(height: 20),
          ElevatedButton.icon(
            onPressed: _processing ? null : _submitPayment,
            icon: const Icon(Icons.lock_outline),
            label: Text(_processing ? 'Đang xử lý giao dịch...' : 'Thanh toán ngay (${fmt.format(finalAmount)}đ)'),
          ),
        ],
      ),
    );
  }
}
