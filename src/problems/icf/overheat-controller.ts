import type { Problem, TestCase } from '../types'
import cases from './overheat-controller.tests.json'
import referencePython from './overheat-controller.reference.py?raw'
import runnerPython from './overheat-controller.runner.py?raw'
import starterPython from './overheat-controller.starter.py?raw'

const description = `
<p>Bạn đang dựng bộ điều khiển chống quá nhiệt cho một vi xử lý nhiều nhân. Hệ thống quản lý một nguồn tản nhiệt bị động dùng chung và tản nhiệt chủ động riêng cho từng nhân.</p>

<h3>Trạng thái ban đầu</h3>
<ul>
  <li>Đầu vào khi khởi tạo: sức tản nhiệt bị động <code>passive_capacity</code> tính bằng W, sức tản nhiệt chủ động mỗi nhân <code>active_capacity</code> tính bằng W, và danh sách mã nhân.</li>
  <li>Mọi nhân bắt đầu ở 20.0 độ C và không bao giờ xuống dưới mốc này.</li>
  <li>Mỗi nhân bắt đầu ở trạng thái chạy, tải 0.0 W, tản nhiệt chủ động tắt, trạng thái là <code>idle</code>.</li>
</ul>

<h3>Ba trạng thái</h3>
<ul>
  <li><code>shutdown</code>: nhân đã tắt do quá nhiệt, tức chạm mốc 80.0 độ C.</li>
  <li><code>cooling</code>: nhân đang chạy và đang bật tản nhiệt chủ động.</li>
  <li><code>idle</code>: nhân đang chạy và không bật tản nhiệt chủ động.</li>
</ul>

<h3>Phạt rung</h3>
<p>Tản nhiệt chủ động gây rung cơ học làm giảm sức tản nhiệt bị động. Với k nhân đang bật tản nhiệt chủ động, phần trăm phạt là tổng của 10 chia cho số Fibonacci thứ i, với i chạy từ 1 tới k. Dãy Fibonacci dùng ở đây là 1, 2, 3, 5, 8 và tiếp tục.</p>
<pre><code>k = 1  ->  10%
k = 2  ->  10% + 5% = 15%
k = 3  ->  15% + 3.333...% = 18.333...%</code></pre>
<p>Sức tản nhiệt bị động hiệu dụng là <code>max(0.0, passive_capacity * (1.0 - penalty / 100))</code>.</p>

<h3>Phân bổ tản nhiệt bị động</h3>
<ul>
  <li>Nhu cầu của mỗi nhân là <code>load + 2.0</code> W. Mọi nhân đều đòi 2.0 W, kể cả nhân đã tắt với tải 0 W.</li>
  <li>Nếu tổng nhu cầu không vượt sức hiệu dụng thì mỗi nhân nhận đủ nhu cầu của nó.</li>
  <li>Nếu tổng nhu cầu vượt sức hiệu dụng thì chia theo tỉ lệ: phần nhận được bằng sức hiệu dụng nhân với nhu cầu của nhân đó chia tổng nhu cầu.</li>
</ul>

<h3>Nhiệt dư và tốc độ đổi nhiệt</h3>
<pre><code>net_heat = load - passive_allocated - (active_capacity nếu đang bật tản nhiệt chủ động, ngược lại 0)
dT/dt    = 0.02 * net_heat   (đơn vị độ C trên giây)</code></pre>

<h3>Chọn nhân bật tản nhiệt chủ động</h3>
<p>Duyệt lặp trên các nhân đang chạy. Một nhân bật tản nhiệt chủ động nếu nhiệt độ của nó lớn hơn 60.0 độ C, hoặc tốc độ đổi nhiệt dự đoán lớn hơn 0.5 độ C trên giây khi tính với tập nhân đang bật hiện tại.</p>
<p>Mỗi lần có nhân bật thêm thì phạt rung và bảng phân bổ đổi theo, nên phải tính lại và lặp cho tới khi không còn nhân nào vượt ngưỡng.</p>

<h3>Thứ tự xử lý trong một Tick</h3>
<ol>
  <li>Đẩy trạng thái nhiệt tới trước theo <code>dt = timestamp - last_timestamp</code>, dùng tập tản nhiệt chủ động của khoảng thời gian vừa qua.</li>
  <li>Kiểm tra quá nhiệt. Nhân đang chạy mà chạm 80.0 độ C thì tắt ngay: đánh dấu đã tắt, đặt tải về 0.0, tắt tản nhiệt chủ động.</li>
  <li>Áp dụng tải chờ và khởi động lại. Nhân đã tắt mà có tải chờ chỉ chạy lại nếu nhiệt độ quan sát ở bước này nhỏ hơn hẳn 50.0 độ C. Nhân đang chạy mà có tải chờ thì cập nhật tải. Sau đó xoá hết tải chờ.</li>
  <li>Xác định tản nhiệt chủ động cho khoảng thời gian sắp tới, xét mọi nhân đang chạy.</li>
  <li>Trả về danh sách chuỗi dạng <code>core_id=status</code> cho những nhân có trạng thái khác lần báo cáo gần nhất, theo đúng thứ tự nhân lúc khởi tạo.</li>
</ol>

<h3>Giao diện cần hiện thực</h3>
<pre><code>class Controller:
    def __init__(self, passive_capacity, active_capacity, core_ids)
    def set_core_load(self, timestamp, core_id, load)   # ghi tải chờ
    def tick(self, timestamp) -> list[str]              # danh sách trạng thái đổi
    def get_core_temperature(self, core_id) -> float
    def get_core_status(self, core_id) -> str</code></pre>
<p>Trạng thái báo cáo ban đầu của mọi nhân là <code>idle</code>, nên Tick đầu tiên chỉ liệt kê nhân nào rời khỏi <code>idle</code>.</p>
`

export const overheatController: Problem = {
  slug: 'overheat-prevention-controller',
  title: 'Bộ điều khiển chống quá nhiệt',
  difficulty: 'Hard',
  category: 'icf',
  topics: ['Mô phỏng', 'Máy trạng thái', 'Phân bổ tài nguyên'],
  oopFocus: [
    'Tách trách nhiệm giữa nhân và bộ điều khiển',
    'Đóng gói trạng thái đổi theo thời gian',
    'Giữ thứ tự xử lý ổn định khi thêm luật mới',
  ],
  summary:
    'Mô phỏng nhiệt nhiều nhân với tản nhiệt bị động dùng chung, tản nhiệt chủ động gây phạt rung, ngắt do quá nhiệt và khởi động lại.',
  description,
  levels: [
    {
      level: 1,
      title: 'Mô hình nhiệt cơ bản',
      goal: 'Nhân, tải, tản nhiệt bị động và sàn nhiệt độ',
      description:
        'Dựng lớp nhân và bộ điều khiển. Cài phân bổ tản nhiệt bị động đầy đủ và theo tỉ lệ, tính nhiệt dư, đẩy nhiệt độ theo thời gian và chặn ở sàn 20 độ C. Test tầng này giữ tải đủ thấp nên chưa có nhân nào cần tản nhiệt chủ động.',
    },
    {
      level: 2,
      title: 'Tản nhiệt chủ động và phạt rung',
      goal: 'Chọn nhân bật tản nhiệt theo vòng lặp',
      description:
        'Thêm vòng lặp chọn nhân bật tản nhiệt chủ động. Mỗi lần có nhân bật thì phạt rung tăng, sức bị động giảm, nên phải tính lại phân bổ và xét tiếp. Tick bắt đầu báo trạng thái cooling.',
    },
    {
      level: 3,
      title: 'Ngắt do quá nhiệt',
      goal: 'Tắt nhân chạm 80 độ C',
      description:
        'Nhân chạm 80.0 độ C thì tắt ngay trong bước 2 của Tick. Nhân đã tắt về tải 0 nhưng vẫn đòi 2.0 W tản nhiệt bị động, nên nó vẫn ảnh hưởng tới phần chia của các nhân còn lại.',
    },
    {
      level: 4,
      title: 'Khởi động lại',
      goal: 'Đưa nhân đã tắt quay lại làm việc',
      description:
        'Nhân đã tắt mà có tải chờ sẽ chạy lại nếu nhiệt độ ở bước 3 nhỏ hơn hẳn 50.0 độ C. Nếu vẫn còn nóng thì tải chờ bị bỏ và nhân giữ nguyên trạng thái tắt.',
    },
  ],
  hints: [
    'Cho lớp Core tự giữ nhiệt độ, tải, cờ tắt và cờ tản nhiệt của nó. Bộ điều khiển chỉ điều phối, không đụng thẳng vào từng biến.',
    'Tách hàm tính sức bị động hiệu dụng và hàm phân bổ ra riêng. Vòng lặp chọn tản nhiệt chủ động sẽ gọi lại chúng nhiều lần.',
    'Vòng lặp chọn tản nhiệt phải bắt đầu lại từ tập rỗng ở mỗi Tick, không giữ tập của Tick trước.',
    'Trạng thái báo cáo lần trước nên nằm trong Core. Như vậy bước báo cáo chỉ là duyệt các nhân và hỏi từng nhân xem có gì đổi không.',
    'Nhân đã tắt vẫn nằm trong bảng nhu cầu với 2.0 W. Bỏ sót chỗ này sẽ làm sai phần chia của mọi nhân còn lại.',
  ],
  editorial: `
<p>Chỗ dễ hỏng nhất của bài này không phải công thức mà là ranh giới trách nhiệm. Nếu nhét hết vào một class thì tới tầng 3 sẽ thành một hàm tick dài cả trăm dòng và không sửa nổi.</p>
<h3>Chia việc</h3>
<ul>
  <li><strong>Core</strong> giữ nhiệt độ, tải, cờ tắt, cờ tản nhiệt chủ động, tải chờ và trạng thái đã báo cáo. Nó biết cách tự tắt, tự trôi nhiệt và tự nói trạng thái của mình đổi hay chưa.</li>
  <li><strong>Controller</strong> chỉ điều phối. Nó tính sức bị động hiệu dụng, chia phần, chạy vòng lặp chọn tản nhiệt và gọi năm bước của Tick theo đúng thứ tự.</li>
</ul>
<h3>Vì sao vòng lặp chọn tản nhiệt phải lặp</h3>
<p>Bật thêm một nhân làm phạt rung tăng, sức bị động giảm, nên mọi nhân còn lại nhận ít hơn và có thể vượt ngưỡng 0.5 độ C trên giây. Đó là hiệu ứng dây chuyền. Mỗi vòng chỉ bật đúng một nhân rồi tính lại toàn bộ, làm vậy kết quả mới ổn định và không phụ thuộc thứ tự duyệt.</p>
<h3>Bẫy hay gặp</h3>
<ul>
  <li>Quên rằng nhân đã tắt vẫn đòi 2.0 W. Sai chỗ này thì mọi con số sau đó lệch theo.</li>
  <li>Áp tải chờ trước khi kiểm tra quá nhiệt. Thứ tự năm bước là bắt buộc.</li>
  <li>Giữ lại tập nhân đang tản nhiệt từ Tick trước thay vì tính lại từ đầu.</li>
  <li>Dùng lớn hơn hoặc bằng cho mốc khởi động lại. Đề nói nhỏ hơn hẳn 50.0 độ C.</li>
</ul>
<p>Lời giải tham chiếu ở dưới giữ hàm tick chỉ còn năm dòng gọi năm bước. Đó là mục tiêu thiết kế của bài.</p>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
