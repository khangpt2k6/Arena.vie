import type { Problem, TestCase } from '../types'
import cases from './lru-cache.tests.json'
import referencePython from './lru-cache.reference.py?raw'
import runnerPython from './lru-cache.runner.py?raw'
import starterPython from './lru-cache.starter.py?raw'

const description = `
<p>Cài một bộ nhớ đệm loại bỏ theo nguyên tắc lâu không dùng nhất. Mọi thao tác phải chạy trong thời gian hằng số, nên bài này không phải chuyện thuật toán mà là chuyện chia lớp cho đúng.</p>

<h3>Giao diện cần hiện thực</h3>
<ul>
  <li><code>LRUCache(capacity)</code> tạo bộ đệm với sức chứa cho trước. Sức chứa có thể bằng 0.</li>
  <li><code>get(key)</code> trả về giá trị và đánh dấu khoá đó là mới dùng. Không có thì trả về <code>-1</code>.</li>
  <li><code>put(key, value)</code> ghi giá trị và đánh dấu mới dùng. Khoá đã có thì cập nhật giá trị. Khoá mới mà đầy thì loại bỏ khoá lâu không dùng nhất trước khi thêm.</li>
  <li><code>size()</code> trả về số khoá đang giữ.</li>
  <li><code>keys()</code> trả về danh sách khoá theo thứ tự từ mới dùng nhất tới lâu không dùng nhất.</li>
  <li><code>stats()</code> trả về dict có ba khoá <code>hits</code>, <code>misses</code>, <code>evictions</code>.</li>
</ul>

<h3>Luật đếm</h3>
<ul>
  <li>Mỗi lần <code>get</code> tìm thấy thì <code>hits</code> tăng một. Không tìm thấy thì <code>misses</code> tăng một.</li>
  <li><code>put</code> không đụng gì tới <code>hits</code> và <code>misses</code>.</li>
  <li>Mỗi lần loại bỏ một khoá do hết chỗ thì <code>evictions</code> tăng một.</li>
</ul>

<h3>Trường hợp sức chứa bằng 0</h3>
<p>Bộ đệm không giữ gì cả. <code>put</code> không làm gì, <code>get</code> luôn trả về <code>-1</code> và tính là một lần trượt, còn <code>evictions</code> giữ nguyên 0.</p>
`

export const lruCache: Problem = {
  slug: 'lru-cache',
  title: 'Bộ nhớ đệm LRU',
  difficulty: 'Medium',
  category: 'classic',
  topics: ['Cấu trúc dữ liệu', 'Danh sách liên kết', 'Bộ nhớ đệm'],
  oopFocus: [
    'Tách cấu trúc dữ liệu ra khỏi chính sách dùng nó',
    'Ô canh gác để loại bỏ nhánh biên',
    'Giữ bất biến giữa hai cấu trúc song song',
  ],
  summary:
    'Cài bộ đệm LRU với thao tác thời gian hằng số. Tách danh sách độ mới cũ thành lớp riêng để phần con trỏ không rò ra ngoài.',
  description,
  levels: [
    {
      level: 1,
      title: 'Đọc, ghi và loại bỏ',
      goal: 'Luồng chính của bộ đệm',
      description:
        'Cài danh sách liên kết đôi và bản đồ khoá tới ô. Đọc một khoá phải đẩy nó lên đầu danh sách, và thêm khi đã đầy phải loại bỏ ô ở cuối.',
    },
    {
      level: 2,
      title: 'Các trường hợp biên',
      goal: 'Ghi đè, sức chứa một và sức chứa không',
      description:
        'Ghi đè khoá đã có thì không được đổi số lượng phần tử. Sức chứa bằng 0 thì bộ đệm không giữ gì và cũng không được ném lỗi.',
    },
    {
      level: 3,
      title: 'Thống kê',
      goal: 'Đếm trúng, trượt và loại bỏ',
      description:
        'Thêm ba bộ đếm. Chúng phải phản ánh đúng định nghĩa ở đề, đặc biệt là put không được tính vào trúng hay trượt.',
    },
  ],
  hints: [
    'Dùng hai ô canh gác ở hai đầu danh sách. Khi đó thêm và xoá không cần kiểm tra danh sách rỗng hay đang đứng ở đầu cuối.',
    'Cho lớp danh sách chỉ lo phần nối con trỏ, còn lớp cache lo chính sách. Hai việc này lẫn vào nhau là nguồn lỗi chính của bài.',
    'Sau khi gỡ một ô ra khỏi danh sách, nhớ xoá luôn khoá tương ứng trong dict. Hai cấu trúc phải luôn khớp nhau.',
    'Trường hợp sức chứa bằng 0 nên chặn ngay đầu hàm put, trước khi động tới phần loại bỏ.',
  ],
  editorial: `
<p>Ai cũng biết lời giải là dict cộng danh sách liên kết đôi. Điều bài này thật sự kiểm tra là bạn có tách được hai thứ đó ra không.</p>
<h3>Vì sao tách RecencyList ra riêng</h3>
<p>Phần nối con trỏ là nơi sinh lỗi nhiều nhất, và nó không liên quan gì tới khái niệm bộ đệm. Khi nó nằm trong một lớp riêng, bạn có thể đọc lớp cache mà không phải nghĩ về con trỏ, và ngược lại. Lớp cache khi đó chỉ còn ba ý: tra dict, đẩy lên đầu, loại bỏ ở cuối.</p>
<h3>Bất biến phải giữ</h3>
<p>Số ô trong danh sách luôn bằng số khoá trong dict. Mọi lỗi khó chịu của bài này đều là do một trong hai bên bị đổi mà bên kia thì không. Cách phòng tốt nhất là chỉ có đúng một chỗ thêm và đúng một chỗ xoá.</p>
<h3>Bẫy hay gặp</h3>
<ul>
  <li>Ghi đè khoá đã có nhưng vẫn chạy phần loại bỏ, làm mất oan một khoá khác.</li>
  <li>Loại bỏ ô ở cuối mà quên xoá khoá trong dict, khiến lần get sau trả về một ô đã rời danh sách.</li>
  <li>Tính put là một lần trúng hoặc trượt. Đề nói rõ là không.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
