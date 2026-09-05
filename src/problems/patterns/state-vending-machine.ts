import type { Problem, TestCase } from '../types'
import cases from './state-vending-machine.tests.json'
import referencePython from './state-vending-machine.reference.py?raw'
import runnerPython from './state-vending-machine.runner.py?raw'
import starterPython from './state-vending-machine.starter.py?raw'

const description = `
<p>Máy bán hàng tự động là ví dụ kinh điển của mẫu State. Cùng một thao tác cho ra kết quả khác nhau tuỳ máy đang ở trạng thái nào, nên mỗi trạng thái nên là một lớp riêng thay vì một chuỗi if.</p>

<h3>Ba trạng thái</h3>
<ul>
  <li><code>idle</code>: chưa có tiền trong máy.</li>
  <li><code>has_money</code>: đã có tiền nhưng chưa chọn được hàng.</li>
  <li><code>ready</code>: đã chọn hàng và đủ tiền, chờ nhả hàng.</li>
</ul>

<h3>Các thao tác</h3>
<p><code>restock(item, count, price)</code> nạp thêm hàng. Nếu ô hàng đã có thì cộng dồn số lượng và đặt lại giá theo giá mới. Trả về <code>stocked TÊN SỐ_LƯỢNG @ GIÁ</code>. Thao tác này chạy được ở mọi trạng thái và không đổi trạng thái.</p>
<p><code>insert_coin(amount)</code>:</p>
<ul>
  <li>Mệnh giá không dương thì trả về <code>rejected</code> và không đổi gì cả.</li>
  <li>Ngược lại cộng vào số dư và trả về <code>balance SỐ_DƯ</code>. Từ <code>idle</code> thì chuyển sang <code>has_money</code>. Đang ở <code>ready</code> thì vẫn ở <code>ready</code>.</li>
</ul>
<p><code>select(item)</code>:</p>
<ul>
  <li>Ở <code>idle</code> thì trả về <code>insert coin first</code>.</li>
  <li>Hàng không có trong máy thì <code>unknown item</code>.</li>
  <li>Hàng đã hết thì <code>sold out</code>.</li>
  <li>Không đủ tiền thì <code>need THIẾU more</code>, giữ nguyên trạng thái và giữ nguyên lựa chọn cũ nếu có.</li>
  <li>Đủ tiền thì ghi nhận lựa chọn, chuyển sang <code>ready</code>, trả về <code>ready TÊN</code>.</li>
</ul>
<p><code>dispense()</code>: chỉ chạy được ở <code>ready</code>, ngược lại trả về <code>nothing selected</code>. Khi chạy được thì trừ một đơn vị hàng, tính tiền thừa bằng số dư trừ giá, đưa số dư về 0, xoá lựa chọn, quay về <code>idle</code> và trả về <code>dispensed TÊN change TIỀN_THỪA</code>.</p>
<p><code>refund()</code>: chạy được ở mọi trạng thái. Trả lại toàn bộ số dư, xoá lựa chọn, quay về <code>idle</code> và trả về <code>refunded SỐ_TIỀN</code>. Số dư đang là 0 thì vẫn trả về <code>refunded 0</code>.</p>
<p>Ngoài ra cần <code>state_name()</code> trả về tên trạng thái hiện tại, và <code>stock(item)</code> trả về số lượng còn lại, bằng 0 nếu máy không có mặt hàng đó.</p>
`

export const stateVendingMachine: Problem = {
  slug: 'state-vending-machine',
  title: 'State: máy bán hàng tự động',
  difficulty: 'Medium',
  category: 'pattern',
  topics: ['State', 'Máy trạng thái', 'Uỷ quyền'],
  oopFocus: [
    'Mỗi trạng thái là một lớp, không phải một nhánh if',
    'Uỷ quyền thao tác cho đối tượng trạng thái',
    'Đặt hành vi mặc định ở lớp cơ sở',
  ],
  summary:
    'Cài máy bán hàng theo mẫu State. Cùng một thao tác cho kết quả khác nhau tuỳ trạng thái, và mỗi trạng thái là một lớp riêng.',
  description,
  levels: [
    {
      level: 1,
      title: 'Luồng mua cơ bản',
      goal: 'Bỏ tiền, chọn hàng, nhả hàng',
      description:
        'Dựng ba lớp trạng thái và cho máy uỷ quyền mọi thao tác cho trạng thái hiện tại. Thao tác không hợp lệ ở một trạng thái phải trả về đúng câu từ chối, không được ném lỗi.',
    },
    {
      level: 2,
      title: 'Hoàn tiền và các trường hợp biên',
      goal: 'Hàng lạ, hàng hết, tiền thừa',
      description:
        'Hoàn tiền chạy được ở mọi trạng thái nên nó thuộc về lớp cơ sở. Thêm nhánh hàng không tồn tại và hàng đã hết, cùng phép tính tiền thừa.',
    },
    {
      level: 3,
      title: 'Chọn lại và bỏ thêm tiền',
      goal: 'Thao tác lặp khi đã ở trạng thái ready',
      description:
        'Ở trạng thái ready người dùng vẫn có thể bỏ thêm tiền và chọn lại món khác. Chọn lại mà không đủ tiền thì lựa chọn cũ được giữ nguyên.',
    },
  ],
  hints: [
    'Đặt hành vi từ chối làm mặc định trên lớp State cơ sở. Trạng thái con chỉ đè lên những gì nó thực sự cho phép.',
    'Cho máy các phương thức nhỏ như add_balance, take_balance, go_to. Lớp trạng thái gọi chúng thay vì thọc thẳng vào biến.',
    'Trạng thái ready giống has_money ở phần bỏ tiền và chọn hàng. Cho ready kế thừa has_money rồi chỉ đè lại phần nhả hàng.',
    'Đừng lưu trạng thái bằng một chuỗi rồi so sánh chuỗi đó ở mọi phương thức. Đó chính là chuỗi if mà mẫu này sinh ra để xoá.',
  ],
  editorial: `
<p>Dấu hiệu để dùng mẫu State rất rõ: mỗi phương thức công khai đều bắt đầu bằng một chuỗi kiểm tra xem đối tượng đang ở tình trạng nào.</p>
<h3>Cách chia</h3>
<p>Máy giữ dữ liệu, tức các ô hàng, số dư và lựa chọn hiện tại. Lớp trạng thái giữ luật, tức thao tác nào được phép và sau đó chuyển sang trạng thái nào. Máy chỉ có một dòng cho mỗi thao tác, đó là gọi lại đúng thao tác đó trên trạng thái hiện tại.</p>
<h3>Lớp cơ sở làm gì</h3>
<p>Phần lớn thao tác ở phần lớn trạng thái đều là từ chối. Đặt các câu từ chối ở lớp cơ sở thì mỗi trạng thái con chỉ còn vài dòng, và ai đọc cũng thấy ngay trạng thái đó cho phép làm gì.</p>
<h3>Bẫy hay gặp</h3>
<ul>
  <li>Cho trạng thái tự sửa thẳng biến của máy. Nên đi qua phương thức nhỏ của máy để giữ ranh giới rõ ràng.</li>
  <li>Quên rằng bỏ thêm tiền khi đang ở ready thì không được rơi ngược về has_money.</li>
  <li>Nhả hàng xong quên xoá lựa chọn, khiến lần nhả tiếp theo lấy nhầm món cũ.</li>
  <li>Hoàn tiền khi số dư đang bằng 0 lại báo lỗi. Đề nói rõ là vẫn trả về refunded 0.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
