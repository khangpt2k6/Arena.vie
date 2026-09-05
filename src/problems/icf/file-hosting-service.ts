import type { Problem, TestCase } from '../types'
import cases from './file-hosting-service.tests.json'
import referencePython from './file-hosting-service.reference.py?raw'
import runnerPython from './file-hosting-service.runner.py?raw'
import starterPython from './file-hosting-service.starter.py?raw'

const description = `
<p>Dựng một dịch vụ lưu trữ tệp trong bộ nhớ. Đề mở rộng qua bốn tầng, mỗi tầng thêm một khái niệm mới, đúng kiểu bài mô phỏng của các bài kiểm tra kỹ năng ngành.</p>

<h3>Tầng 1: tệp</h3>
<ul>
  <li><code>add_file(name, size)</code> trả về <code>True</code> nếu thêm được, <code>False</code> nếu tên đã tồn tại.</li>
  <li><code>get_file_size(name)</code> trả về kích thước, hoặc <code>None</code> nếu không có.</li>
  <li><code>delete_file(name)</code> xoá và trả về kích thước vừa xoá, hoặc <code>None</code> nếu không có.</li>
</ul>

<h3>Tầng 2: tìm kiếm</h3>
<p><code>find_files(prefix, suffix)</code> trả về danh sách chuỗi dạng <code>tên(kích_thước)</code> cho mọi tệp có tên bắt đầu bằng tiền tố và kết thúc bằng hậu tố. Sắp xếp theo kích thước giảm dần, kích thước bằng nhau thì theo tên tăng dần. Chỉ lấy tối đa 10 kết quả đầu.</p>

<h3>Tầng 3: người dùng và hạn mức</h3>
<ul>
  <li><code>add_user(user_id, capacity)</code> trả về hạn mức, hoặc <code>None</code> nếu mã người dùng đã tồn tại.</li>
  <li><code>add_file_by(user_id, name, size)</code> trả về hạn mức còn lại sau khi thêm. Trả về <code>None</code> nếu người dùng không tồn tại, tên tệp đã có, hoặc hạn mức còn lại không đủ.</li>
  <li><code>merge_users(target_id, source_id)</code> chuyển toàn bộ tệp của nguồn sang đích, cộng hạn mức của nguồn vào đích rồi xoá nguồn. Trả về hạn mức còn lại của đích. Trả về <code>None</code> nếu một trong hai không tồn tại hoặc hai mã trùng nhau.</li>
  <li>Tệp thêm bằng <code>add_file</code> ở tầng 1 không thuộc về người dùng nào và không tính vào hạn mức của ai.</li>
</ul>

<h3>Tầng 4: sao lưu và khôi phục</h3>
<ul>
  <li><code>backup_user(user_id)</code> chụp lại danh sách tệp hiện tại của người dùng và trả về số tệp đã chụp. Trả về <code>None</code> nếu người dùng không tồn tại. Chụp mới đè lên bản chụp cũ.</li>
  <li><code>restore_user(user_id)</code> xoá mọi tệp hiện tại của người dùng rồi dựng lại từ bản chụp. Tên nào đã bị người khác chiếm trong lúc đó thì bỏ qua. Trả về số tệp thực sự dựng lại được. Trả về <code>None</code> nếu người dùng không tồn tại hoặc chưa từng sao lưu.</li>
</ul>
`

export const fileHostingService: Problem = {
  slug: 'file-hosting-service',
  title: 'Dịch vụ lưu trữ tệp',
  difficulty: 'Medium',
  category: 'icf',
  topics: ['Mô phỏng', 'Hạn mức', 'Sắp xếp'],
  oopFocus: [
    'Thêm khái niệm mới mà không viết lại tầng cũ',
    'Giữ hai chỉ mục luôn đồng bộ',
    'Đặt kế toán hạn mức vào lớp người dùng',
  ],
  summary:
    'Dịch vụ lưu trữ tệp mở rộng qua bốn tầng, từ thao tác tệp cơ bản tới hạn mức người dùng, gộp tài khoản và sao lưu.',
  description,
  levels: [
    {
      level: 1,
      title: 'Thao tác tệp',
      goal: 'Thêm, đọc kích thước, xoá',
      description:
        'Dựng lớp tệp và bảng tra theo tên. Đây là phần dễ nhất nhưng cũng là phần quyết định ba tầng sau có thêm được gọn hay không.',
    },
    {
      level: 2,
      title: 'Tìm kiếm có thứ tự',
      goal: 'Lọc theo tiền tố và hậu tố',
      description:
        'Thêm tìm kiếm với thứ tự sắp xếp hai mức và giới hạn mười kết quả. Chú ý trường hợp tiền tố hoặc hậu tố rỗng.',
    },
    {
      level: 3,
      title: 'Người dùng và hạn mức',
      goal: 'Kế toán dung lượng, gộp tài khoản',
      description:
        'Mỗi người dùng có hạn mức riêng. Xoá tệp phải trả lại dung lượng cho chủ của nó. Gộp tài khoản chuyển cả tệp lẫn hạn mức.',
    },
    {
      level: 4,
      title: 'Sao lưu và khôi phục',
      goal: 'Chụp trạng thái và dựng lại',
      description:
        'Sao lưu chụp lại danh sách tệp của người dùng. Khôi phục dựng lại từ bản chụp và bỏ qua những tên đã bị người khác chiếm trong thời gian đó.',
    },
  ],
  hints: [
    'Cho lớp người dùng tự giữ phần đã dùng và tự cộng trừ khi gắn hay gỡ tệp. Dịch vụ không nên tự tính lại tổng mỗi lần.',
    'Mỗi tệp nên nhớ chủ của nó. Nhờ vậy xoá tệp là trả lại hạn mức đúng người mà không phải quét mọi người dùng.',
    'Khoá sắp xếp cho tìm kiếm là cặp âm kích thước và tên. Một lần sort là đủ cho cả hai mức.',
    'Khi khôi phục, hãy xoá tệp cũ qua chính hàm xoá của bạn. Như vậy phần kế toán hạn mức tự đúng.',
    'Phân biệt rõ chưa từng sao lưu với đã sao lưu một danh sách rỗng. Hai trường hợp này trả về khác nhau.',
  ],
  editorial: `
<p>Bài mô phỏng nhiều tầng không kiểm tra thuật toán. Nó kiểm tra xem tầng 1 của bạn có chịu nổi tầng 4 hay không.</p>
<h3>Quyết định quan trọng nhất nằm ở tầng 1</h3>
<p>Nếu tầng 1 chỉ là một dict từ tên sang số nguyên thì tới tầng 3 bạn phải sửa lại toàn bộ, vì tệp giờ cần biết chủ của nó. Tạo một lớp <code>File</code> ngay từ đầu, dù nó chỉ có hai trường, khiến tầng 3 chỉ là thêm một trường nữa.</p>
<h3>Kế toán hạn mức</h3>
<p>Có hai cách: tính lại tổng mỗi lần, hoặc cộng trừ dần. Cách thứ hai nhanh hơn nhưng dễ lệch nếu có nhiều chỗ sửa. Cách phòng là chỉ có đúng hai phương thức được đụng vào con số đó, là gắn tệp và gỡ tệp.</p>
<h3>Vì sao khôi phục phải bỏ qua tên đã bị chiếm</h3>
<p>Giữa lúc sao lưu và lúc khôi phục, một người khác có thể đã tạo tệp trùng tên. Ghi đè lên tệp của người khác là mất dữ liệu, nên đề chọn bỏ qua. Đây là loại quyết định mà bài mô phỏng hay đưa vào để xem bạn có đọc kỹ đề không.</p>
<h3>Bẫy hay gặp</h3>
<ul>
  <li>Xoá tệp mà quên trả lại hạn mức cho chủ, làm người dùng dần hết chỗ một cách vô lý.</li>
  <li>Gộp tài khoản chỉ chuyển tệp mà quên cộng hạn mức, hoặc quên đổi chủ của từng tệp.</li>
  <li>Cho phép gộp một tài khoản với chính nó, làm mất sạch tệp của nó.</li>
  <li>Trả về 0 thay vì None khi chưa từng sao lưu.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
