import type { Problem, TestCase } from '../types'
import cases from './observer-stock-ticker.tests.json'
import referencePython from './observer-stock-ticker.reference.py?raw'
import runnerPython from './observer-stock-ticker.runner.py?raw'
import starterPython from './observer-stock-ticker.starter.py?raw'

const description = `
<p>Một bảng giá chứng khoán cần báo cho nhiều bên quan tâm mỗi khi giá đổi. Bài này luyện mẫu Observer, tức là chủ thể phát tin không được biết gì về lớp cụ thể của bên nhận tin.</p>

<h3>Lớp Stock, tức chủ thể</h3>
<ul>
  <li><code>Stock(symbol, price)</code> tạo mã với giá ban đầu.</li>
  <li><code>subscribe(observer)</code> thêm một bên quan sát. Đăng ký lại cùng một đối tượng thì bỏ qua, không nhân đôi.</li>
  <li><code>unsubscribe(observer)</code> gỡ bên quan sát. Gỡ một đối tượng không có trong danh sách thì không làm gì cả.</li>
  <li><code>set_price(price)</code> đổi giá. Nếu giá mới bằng giá cũ thì không báo cho ai. Nếu khác thì gọi <code>on_price_change(symbol, old_price, new_price)</code> trên từng bên quan sát, theo đúng thứ tự đăng ký.</li>
  <li><code>price</code> là thuộc tính chỉ đọc trả về giá hiện tại.</li>
</ul>

<h3>Hai bên quan sát cụ thể</h3>
<ul>
  <li><code>PriceLogger()</code> ghi vào danh sách <code>messages</code> chuỗi dạng <code>MÃ cũ -&gt; mới</code>, hai chữ số thập phân. Ví dụ <code>ACME 100.00 -&gt; 101.50</code>.</li>
  <li><code>ThresholdAlert(threshold)</code> chỉ ghi khi giá vượt qua ngưỡng theo chiều lên, tức giá cũ không lớn hơn ngưỡng và giá mới lớn hơn hẳn ngưỡng. Chuỗi ghi có dạng <code>ALERT MÃ giá_mới</code>, hai chữ số thập phân.</li>
</ul>
<p>Cả hai đều phải có thuộc tính <code>messages</code> là danh sách chuỗi, vì bộ chấm đọc trực tiếp danh sách này.</p>

<h3>Điều kiện quyết định</h3>
<p>Bộ chấm có lớp quan sát của riêng nó, không kế thừa lớp nào của bạn, chỉ có đúng một phương thức <code>on_price_change</code>. Nếu <code>Stock</code> kiểm tra kiểu hoặc gọi thẳng vào lớp cụ thể thì tầng 3 sẽ trượt.</p>
`

export const observerStockTicker: Problem = {
  slug: 'observer-stock-ticker',
  title: 'Observer: bảng giá chứng khoán',
  difficulty: 'Easy',
  category: 'pattern',
  topics: ['Observer', 'Tách phụ thuộc', 'Callback'],
  oopFocus: [
    'Lập trình theo giao diện chứ không theo lớp cụ thể',
    'Chủ thể không biết gì về bên nhận tin',
    'Quản lý danh sách đăng ký an toàn',
  ],
  summary:
    'Cài mẫu Observer cho một bảng giá. Chủ thể phải nhận bất kỳ đối tượng nào có đúng phương thức cần thiết.',
  description,
  levels: [
    {
      level: 1,
      title: 'Chủ thể và bên ghi nhật ký',
      goal: 'Đăng ký, huỷ đăng ký, phát tin',
      description:
        'Cài Stock với danh sách đăng ký và PriceLogger. Chú ý ba luật nhỏ: không nhân đôi khi đăng ký trùng, không báo khi giá không đổi, và huỷ đăng ký thì ngừng nhận ngay.',
    },
    {
      level: 2,
      title: 'Bên quan sát thứ hai',
      goal: 'Thêm hành vi mới mà không sửa Stock',
      description:
        'Thêm ThresholdAlert. Nếu Stock cần sửa dòng nào để đón lớp mới này thì thiết kế đang sai. Chỉ được thêm lớp, không đụng vào chủ thể.',
    },
    {
      level: 3,
      title: 'Bên quan sát lạ',
      goal: 'Chứng minh chủ thể không gắn cứng kiểu',
      description:
        'Bộ chấm truyền vào một đối tượng do nó tự viết. Stock phải chấp nhận vì đối tượng đó có phương thức đúng tên, không cần kế thừa gì cả.',
    },
  ],
  hints: [
    'Giữ danh sách đăng ký ở dạng list để thứ tự phát tin đúng thứ tự đăng ký.',
    'Khi phát tin hãy duyệt trên một bản sao của danh sách. Bên quan sát có thể tự huỷ đăng ký ngay trong callback.',
    'Không dùng isinstance trong Stock. Nếu bạn thấy mình cần nó thì mẫu Observer đang bị phá.',
    'Điều kiện vượt ngưỡng là giá cũ nhỏ hơn hoặc bằng ngưỡng và giá mới lớn hơn hẳn ngưỡng. Chạm đúng ngưỡng chưa tính là vượt.',
  ],
  editorial: `
<p>Toàn bộ giá trị của mẫu Observer nằm ở một câu: chủ thể chỉ biết tới một hợp đồng, không biết tới lớp nào.</p>
<h3>Điểm mấu chốt</h3>
<p>Trong Python bạn thậm chí không cần lớp cơ sở. Chỉ cần gọi <code>observer.on_price_change(...)</code> là đủ, vì bất kỳ đối tượng nào có phương thức đó đều dùng được. Lớp <code>Observer</code> ở đây đóng vai trò tài liệu, không phải ràng buộc.</p>
<h3>Vì sao phải duyệt trên bản sao</h3>
<p>Nếu một bên quan sát gọi <code>unsubscribe</code> ngay trong lúc nhận tin, danh sách gốc bị đổi giữa vòng lặp và một số bên khác sẽ bị bỏ sót. Duyệt trên <code>list(self._observers)</code> loại hẳn nhóm lỗi này.</p>
<h3>Bẫy hay gặp</h3>
<ul>
  <li>Báo tin cả khi giá không đổi. Đề nói rõ là không báo.</li>
  <li>Dùng set để lưu bên quan sát. Set không giữ thứ tự nên kết quả sẽ chập chờn.</li>
  <li>Viết <code>if isinstance(observer, PriceLogger)</code> rồi xử lý riêng. Đó chính là thứ mẫu này sinh ra để xoá bỏ.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
