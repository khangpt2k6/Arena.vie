import type { Problem, TestCase } from '../types'
import cases from './strategy-shipping-quotes.tests.json'
import referencePython from './strategy-shipping-quotes.reference.py?raw'
import runnerPython from './strategy-shipping-quotes.runner.py?raw'
import starterPython from './strategy-shipping-quotes.starter.py?raw'

const description = `
<p>Một cửa hàng cần báo giá vận chuyển theo nhiều cách tính khác nhau, và danh sách cách tính sẽ còn dài ra. Bài này luyện mẫu Strategy: mỗi cách tính là một lớp riêng, còn bộ báo giá chỉ gọi chung một phương thức.</p>

<h3>Ba cách tính có sẵn</h3>
<table>
  <tr><th>Lớp</th><th>Công thức</th></tr>
  <tr><td><code>StandardShipping</code></td><td><code>0.5 * weight + 0.1 * distance</code></td></tr>
  <tr><td><code>ExpressShipping</code></td><td><code>1.2 * weight + 0.25 * distance + 5.0</code></td></tr>
  <tr><td><code>FreightShipping</code></td><td>Dưới 50 kg thì cố định <code>40.0</code>. Từ 50 kg trở lên thì <code>0.3 * weight + 0.05 * distance</code>.</td></tr>
</table>
<p>Mỗi lớp chỉ cần một phương thức <code>quote(weight, distance)</code> trả về số thực.</p>

<h3>Lớp ShippingCalculator</h3>
<ul>
  <li><code>register(name, strategy)</code> gắn một cách tính vào một tên. Đăng ký lại cùng tên thì đè lên cái cũ và giữ nguyên vị trí cũ trong thứ tự.</li>
  <li><code>unregister(name)</code> gỡ tên đó. Gỡ tên không tồn tại thì không làm gì.</li>
  <li><code>names()</code> trả về danh sách tên theo thứ tự đăng ký.</li>
  <li><code>quote(name, weight, distance)</code> trả về giá. Nếu tên chưa đăng ký thì ném <code>KeyError</code>.</li>
  <li><code>quote_all(weight, distance)</code> trả về danh sách cặp tên và giá, theo thứ tự đăng ký.</li>
  <li><code>cheapest(weight, distance)</code> trả về cặp tên và giá rẻ nhất. Bằng giá thì lấy cái đăng ký trước. Chưa có cách tính nào thì trả về <code>None</code>.</li>
</ul>

<h3>Điều kiện quyết định</h3>
<p>Bộ chấm đăng ký thêm những lớp do chính nó viết, không kế thừa lớp nào của bạn. Nếu <code>ShippingCalculator</code> có bất kỳ chỗ nào rẽ nhánh theo tên hay theo kiểu thì tầng 3 sẽ trượt.</p>
`

export const strategyShippingQuotes: Problem = {
  slug: 'strategy-shipping-quotes',
  title: 'Strategy: báo giá vận chuyển',
  difficulty: 'Easy',
  category: 'pattern',
  topics: ['Strategy', 'Đa hình', 'Nguyên tắc mở đóng'],
  oopFocus: [
    'Thay chuỗi if else bằng đa hình',
    'Thêm hành vi bằng cách thêm lớp, không sửa lớp cũ',
    'Giữ thứ tự đăng ký ổn định',
  ],
  summary:
    'Cài mẫu Strategy cho báo giá vận chuyển. Thêm cách tính mới phải là thêm một lớp, không phải sửa bộ báo giá.',
  description,
  levels: [
    {
      level: 1,
      title: 'Ba cách tính và một sổ đăng ký',
      goal: 'Đăng ký, gỡ, báo giá một tên',
      description:
        'Cài ba lớp tính cuoc và sổ đăng ký trong ShippingCalculator. Tên chưa đăng ký thì ném KeyError chứ không trả về giá trị mặc định.',
    },
    {
      level: 2,
      title: 'Báo giá hàng loạt',
      goal: 'quote_all và cheapest',
      description:
        'Trả về mọi báo giá theo thứ tự đăng ký, và chọn cái rẻ nhất. Chú ý hai trường hợp biên: chưa có cách tính nào, và hai cách tính bằng giá nhau.',
    },
    {
      level: 3,
      title: 'Cách tính lạ',
      goal: 'Chứng minh bộ báo giá không gắn cứng kiểu',
      description:
        'Bộ chấm đăng ký lớp của riêng nó. Bộ báo giá của bạn phải dùng được ngay mà không cần biết lớp đó là gì.',
    },
  ],
  hints: [
    'Dict trong Python giữ nguyên thứ tự chèn, nên chỉ cần một dict là đủ cho cả sổ đăng ký lẫn thứ tự.',
    'Gán lại một khoá đã có trong dict thì giữ nguyên vị trí cũ. Đó đúng là hành vi đề yêu cầu khi đăng ký đè.',
    'Viết cheapest dựa trên quote_all thay vì lặp lại phép tính. Ít chỗ để sai hơn.',
    'So sánh bằng dấu nhỏ hơn hẳn khi tìm giá rẻ nhất. Dùng nhỏ hơn hoặc bằng sẽ lấy nhầm cái đăng ký sau khi bằng giá.',
  ],
  editorial: `
<p>Mẫu Strategy giải quyết đúng một thứ: một phép tính có nhiều biến thể và danh sách biến thể sẽ còn dài ra.</p>
<h3>Dấu hiệu nhận ra chỗ cần Strategy</h3>
<p>Khi bạn thấy một hàm có dạng nếu kiểu là A thì tính thế này, nếu là B thì tính thế kia, và mỗi lần thêm loại mới lại phải mở đúng hàm đó ra sửa, thì đó là chỗ dành cho Strategy.</p>
<h3>Trong Python thì nhẹ hơn nhiều</h3>
<p>Bạn không cần lớp cơ sở trừu tượng. Bất kỳ đối tượng nào có <code>quote(weight, distance)</code> đều dùng được, kể cả một hàm bọc trong lớp nhỏ. Lớp <code>ShippingStrategy</code> chỉ để nói rõ hợp đồng cho người đọc.</p>
<h3>Bẫy hay gặp</h3>
<ul>
  <li>Trả về 0.0 hoặc None khi tên chưa đăng ký. Đề nói rõ là ném KeyError, và im lặng nuốt lỗi luôn khó gỡ hơn.</li>
  <li>Dùng nhỏ hơn hoặc bằng khi tìm giá rẻ nhất, làm hỏng luật ưu tiên cái đăng ký trước.</li>
  <li>Xoá rồi thêm lại khi đăng ký đè, làm mục đó nhảy xuống cuối thứ tự.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
