import type { Problem, TestCase } from '../types'
import cases from './parking-lot.tests.json'
import referencePython from './parking-lot.reference.py?raw'
import runnerPython from './parking-lot.runner.py?raw'
import starterPython from './parking-lot.starter.py?raw'

const description = `
<p>Bãi đỗ xe là bài phỏng vấn thiết kế hướng đối tượng cổ điển. Nó nhỏ vừa đủ để làm xong trong một lần ngồi, nhưng đủ chỗ để lộ ra ai đang gom hết mọi thứ vào một lớp.</p>

<h3>Kích thước và chỗ đỗ</h3>
<ul>
  <li>Ba kích thước xếp theo thứ tự <code>small</code>, <code>medium</code>, <code>large</code>.</li>
  <li>Xe kích thước nào cũng đỗ được vào chỗ bằng hoặc lớn hơn nó, nhưng không đỗ được vào chỗ nhỏ hơn.</li>
  <li>Nhãn chỗ đỗ là chữ cái đầu viết hoa cộng số thứ tự tính từ 1, ví dụ <code>S1</code>, <code>M2</code>, <code>L1</code>.</li>
</ul>

<h3>Giao diện cần hiện thực</h3>
<ul>
  <li><code>ParkingLot(small, medium, large)</code> tạo bãi với số chỗ mỗi loại.</li>
  <li><code>park(plate, size)</code> chọn chỗ vừa nhỏ nhất còn trống, ưu tiên số thứ tự nhỏ nhất trong nhóm đó. Trả về nhãn chỗ. Không còn chỗ nào vừa thì trả về <code>full</code>. Biển số đang đỗ rồi thì trả về <code>already parked</code>.</li>
  <li><code>leave(plate, hours)</code> trả chỗ và trả về chuỗi <code>NHÃN PHÍ</code>. Biển số không có trong bãi thì trả về <code>not found</code>.</li>
  <li><code>find(plate)</code> trả về nhãn chỗ đang đỗ, hoặc <code>not found</code>.</li>
  <li><code>available(size)</code> đếm số chỗ trống mà xe kích thước đó đỗ được, tính cả chỗ lớn hơn.</li>
  <li><code>occupancy()</code> trả về chuỗi dạng <code>S 1/2 M 0/2 L 1/1</code>, luôn đủ ba nhóm theo thứ tự đó.</li>
</ul>

<h3>Biểu phí</h3>
<p>Tính theo kích thước của chỗ đỗ, không phải kích thước xe. Chỗ nhỏ 5 một giờ, chỗ vừa 10 một giờ, chỗ lớn 20 một giờ. Số giờ tính tối thiểu là 1, kể cả khi truyền vào 0.</p>
`

export const parkingLot: Problem = {
  slug: 'parking-lot',
  title: 'Bãi đỗ xe nhiều loại chỗ',
  difficulty: 'Medium',
  category: 'classic',
  topics: ['Mô hình hoá', 'Phân bổ tài nguyên', 'Tính phí'],
  oopFocus: [
    'Biến khái niệm trong đề thành lớp',
    'Đặt hành vi cạnh dữ liệu mà nó dùng',
    'Tránh gom mọi thứ vào một lớp điều phối',
  ],
  summary:
    'Thiết kế bãi đỗ xe ba loại chỗ với luật chọn chỗ vừa nhỏ nhất, tra cứu theo biển số và tính phí theo giờ.',
  description,
  levels: [
    {
      level: 1,
      title: 'Xếp chỗ',
      goal: 'Luật chọn chỗ vừa nhỏ nhất',
      description:
        'Dựng lớp chỗ đỗ và lớp nhóm chỗ. Cài luật chọn chỗ vừa nhỏ nhất còn trống, và luật xe lớn không nhét vào chỗ nhỏ hơn.',
    },
    {
      level: 2,
      title: 'Ra vào và tra cứu',
      goal: 'Rời bãi, trùng biển số, đếm chỗ trống',
      description:
        'Rời bãi phải trả lại chỗ cho lần đỗ sau. Đếm chỗ trống phải cộng cả những chỗ lớn hơn kích thước xe.',
    },
    {
      level: 3,
      title: 'Tính phí',
      goal: 'Biểu phí theo kích thước chỗ',
      description:
        'Phí tính theo chỗ đỗ chứ không theo xe, nên một xe nhỏ tràn lên chỗ lớn sẽ phải trả giá chỗ lớn. Số giờ tối thiểu là 1.',
    },
  ],
  hints: [
    'Mỗi khái niệm trong đề nên thành một lớp. Chỗ đỗ, nhóm chỗ cùng kích thước, và cả bãi là ba thứ khác nhau.',
    'Cho lớp chỗ đỗ tự trả lời câu hỏi nó có trống không và có vừa một kích thước xe không. Bãi không cần biết chi tiết đó.',
    'Giữ một dict từ biển số tới chỗ đỗ. Nếu không có nó thì mọi lần tra cứu sẽ phải quét toàn bộ bãi.',
    'Khi rời bãi hãy lấy kích thước từ chỗ đỗ chứ đừng lưu kích thước xe. Biểu phí tính theo chỗ.',
  ],
  editorial: `
<p>Bài này ai cũng làm chạy được. Điểm khác nhau nằm ở chỗ mã của bạn đọc lên có giống mô tả bài toán không.</p>
<h3>Ba lớp, ba câu hỏi</h3>
<ul>
  <li><strong>Spot</strong> trả lời: tôi có trống không, tôi có chứa được kích thước này không.</li>
  <li><strong>Level</strong> trả lời: nhóm này còn chỗ nào trống, còn bao nhiêu chỗ.</li>
  <li><strong>ParkingLot</strong> trả lời: xe này nên vào chỗ nào, ai đang đỗ ở đâu, phí bao nhiêu.</li>
</ul>
<p>Nếu bạn thấy mình viết vòng lặp lồng nhau duyệt từng chỗ ngay trong <code>ParkingLot</code>, đó là dấu hiệu hai lớp dưới đang bị bỏ trống.</p>
<h3>Luật chọn chỗ</h3>
<p>Duyệt các nhóm theo thứ tự kích thước tăng dần và bỏ qua nhóm nhỏ hơn xe. Nhóm đầu tiên còn chỗ chính là nhóm cần dùng. Cách này diễn đạt đúng câu vừa nhỏ nhất trong đề mà không cần sắp xếp gì cả.</p>
<h3>Bẫy hay gặp</h3>
<ul>
  <li>Tính phí theo kích thước xe thay vì kích thước chỗ.</li>
  <li>Quên trả lại chỗ khi xe rời bãi, làm bãi đầy dần một cách vô lý.</li>
  <li>Cho phép cùng một biển số đỗ hai lần, khiến bản đồ tra cứu mất đồng bộ với thực tế.</li>
  <li>Đếm chỗ trống chỉ trong đúng nhóm cùng kích thước, bỏ sót các chỗ lớn hơn.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
