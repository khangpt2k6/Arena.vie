import type { Problem, TestCase } from '../types'
import cases from './text-editor-undo.tests.json'
import referencePython from './text-editor-undo.reference.py?raw'
import runnerPython from './text-editor-undo.runner.py?raw'
import starterPython from './text-editor-undo.starter.py?raw'

const description = `
<p>Cài một trình soạn thảo văn bản nhỏ có gõ chữ, xoá lùi, di chuyển con trỏ, hoàn tác và làm lại. Bài này luyện mẫu Command: mỗi thay đổi là một đối tượng biết cách tự gỡ chính nó.</p>

<h3>Giao diện cần hiện thực</h3>
<ul>
  <li><code>type(chunk)</code> chèn chuỗi tại vị trí con trỏ. Con trỏ nhảy tới cuối phần vừa chèn.</li>
  <li><code>delete(count)</code> xoá tối đa <code>count</code> ký tự nằm ngay trước con trỏ. Nếu phía trước có ít hơn thì xoá hết những gì có. Con trỏ lùi về đầu phần bị xoá.</li>
  <li><code>move(position)</code> đưa con trỏ tới vị trí tuyệt đối, ép về khoảng từ 0 tới độ dài văn bản.</li>
  <li><code>undo()</code> gỡ thay đổi gần nhất. Không còn gì để gỡ thì không làm gì cả.</li>
  <li><code>redo()</code> làm lại thay đổi vừa bị gỡ. Không có gì để làm lại thì không làm gì cả.</li>
  <li><code>text()</code> trả về nội dung, <code>cursor()</code> trả về vị trí con trỏ.</li>
</ul>

<h3>Luật của lịch sử</h3>
<ul>
  <li>Chỉ <code>type</code> và <code>delete</code> vào lịch sử. <code>move</code> không phải thay đổi nội dung nên không vào lịch sử và cũng không xoá hàng đợi làm lại.</li>
  <li>Hoàn tác phải khôi phục cả nội dung lẫn vị trí con trỏ về đúng như trước khi thực hiện thay đổi đó.</li>
  <li>Sau khi hoàn tác, nếu người dùng gõ hay xoá thêm thì toàn bộ hàng đợi làm lại bị xoá sạch.</li>
</ul>
`

export const textEditorUndo: Problem = {
  slug: 'text-editor-undo',
  title: 'Trình soạn thảo có hoàn tác',
  difficulty: 'Medium',
  category: 'classic',
  topics: ['Command', 'Lịch sử thao tác', 'Bao đóng'],
  oopFocus: [
    'Biến thao tác thành đối tượng',
    'Mỗi lệnh tự biết cách gỡ chính nó',
    'Tách dữ liệu tài liệu khỏi lịch sử thao tác',
  ],
  summary:
    'Cài trình soạn thảo nhỏ có hoàn tác và làm lại theo mẫu Command. Mỗi thay đổi là một đối tượng biết tự gỡ.',
  description,
  levels: [
    {
      level: 1,
      title: 'Tài liệu và con trỏ',
      goal: 'Gõ, xoá lùi, di chuyển',
      description:
        'Dựng lớp tài liệu giữ nội dung và con trỏ. Chú ý xoá lùi khi phía trước không đủ ký tự, và ép vị trí con trỏ vào khoảng hợp lệ.',
    },
    {
      level: 2,
      title: 'Hoàn tác',
      goal: 'Mỗi lệnh tự gỡ chính nó',
      description:
        'Biến mỗi thay đổi thành một đối tượng lệnh. Lệnh xoá phải giữ lại đoạn đã xoá, nếu không thì không dán ngược lại được.',
    },
    {
      level: 3,
      title: 'Làm lại',
      goal: 'Hai ngăn xếp và luật xoá hàng đợi',
      description:
        'Thêm ngăn xếp làm lại. Một thay đổi mới sau khi hoàn tác phải xoá sạch hàng đợi làm lại, đúng như mọi trình soạn thảo thật.',
    },
  ],
  hints: [
    'Lệnh cần nhớ vị trí con trỏ trước khi chạy. Đó là thứ duy nhất cho phép hoàn tác khôi phục đúng con trỏ.',
    'Lệnh xoá phải lưu lại chuỗi đã xoá ngay lúc chạy. Đọc lại từ tài liệu lúc gỡ thì đã muộn.',
    'Cắt bớt số ký tự cần xoá ngay trong hàm khởi tạo của lệnh, dựa trên vị trí con trỏ. Phần còn lại sẽ đơn giản hơn nhiều.',
    'Hai ngăn xếp là đủ. Chạy một lệnh mới thì đẩy vào ngăn đã làm và xoá sạch ngăn đã gỡ.',
  ],
  editorial: `
<p>Nếu bạn thử làm hoàn tác bằng cách lưu lại toàn bộ nội dung ở mỗi bước thì nó vẫn chạy, nhưng tốn bộ nhớ theo độ dài văn bản nhân số thao tác, và không mở rộng được sang các thao tác lớn hơn.</p>
<h3>Mẫu Command</h3>
<p>Ý chính là biến động từ thành danh từ. Thay vì gọi một hàm chèn, bạn tạo một đối tượng đại diện cho lần chèn đó. Đối tượng này giữ đủ thông tin để làm và để gỡ, nên lịch sử chỉ là một danh sách các đối tượng như vậy.</p>
<h3>Vì sao lệnh xoá phải giữ lại đoạn đã xoá</h3>
<p>Chèn thì gỡ dễ, chỉ cần biết vị trí và độ dài. Xoá thì khác, thông tin đã mất khỏi tài liệu, nên nếu lệnh không tự giữ một bản thì không có cách nào dựng lại.</p>
<h3>Vì sao move không vào lịch sử</h3>
<p>Người dùng không mong Ctrl Z gỡ một lần bấm mũi tên. Đây là một quyết định thiết kế, không phải chi tiết kỹ thuật, và đề nói rõ để bạn không phải đoán.</p>
<h3>Bẫy hay gặp</h3>
<ul>
  <li>Hoàn tác khôi phục nội dung nhưng bỏ quên con trỏ.</li>
  <li>Quên xoá hàng đợi làm lại khi có thay đổi mới, khiến làm lại dán nhầm một đoạn không còn liên quan.</li>
  <li>Xoá nhiều hơn số ký tự đang có ở phía trước con trỏ.</li>
</ul>
`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  tests: cases as TestCase[],
}
