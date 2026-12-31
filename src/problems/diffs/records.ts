import { code } from './types'
import type { DiffPuzzle } from './types'

/** Money and rounding, missing and odd data, and doing what was asked. */
export const records: DiffPuzzle[] = [
  {
    id: 'exam-grade-sheet',
    title: 'Load the names on a grade sheet in one query',
    ask: 'Opening a grade sheet runs one query for every student on it. Load the students with a single `fetch_many` call instead. What teachers see stays the same: every grade next to the name of the student, or `Left the school` when the student is gone.',
    claim: '`grade_sheet` loads everybody on the sheet with one `fetch_many` call and takes the names from there. An id without a name falls back to `Left the school`.',
    path: 'school/grades.py',
    before: code`
      LEFT = "Left the school"


      def grade_sheet(results, students):
          """(name, grade) for every result of an exam, in the order they came in."""
          rows = []
          for result in results:
              student = students.fetch(result["student_id"])
              rows.append((student.name if student else LEFT, result["grade"]))
          return rows
    `,
    after: code`
      LEFT = "Left the school"


      def grade_sheet(results, students):
          """(name, grade) for every result of an exam, in the order they came in."""
          names = names_by_id([result["student_id"] for result in results], students)
          return [
              (names.get(result["student_id"], LEFT), result["grade"])
              for result in results
          ]


      def names_by_id(ids, students):
          """{id: name} for the students on a sheet, in one query."""
          found = students.fetch_many(ids)
          return dict(zip(ids, (student.name for student in found)))
    `,
    context: {
      path: 'school/students.py',
      text: code`
        from dataclasses import dataclass


        @dataclass(frozen=True)
        class Student:
            id: int
            name: str


        class StudentStore:
            """Reads student records. Every call is one query."""

            def __init__(self, students):
                self._rows = {student.id: student for student in students}

            def fetch(self, student_id):
                """The student, or None for one who left the school."""
                return self._rows.get(student_id)

            def fetch_many(self, ids):
                """The students with these ids, in the order given. Those who left are not included."""
                return [self._rows[student_id] for student_id in ids if student_id in self._rows]
      `,
    },
    tests: {
      path: 'tests/test_grades.py',
      text: code`
        from school.grades import grade_sheet
        from school.students import Student, StudentStore

        STUDENTS = StudentStore([Student(1, "Ana"), Student(2, "Bo"), Student(3, "Cy")])


        def result(student_id, grade):
            return {"student_id": student_id, "grade": grade}


        def test_names_and_grades():
            sheet = [result(2, "B"), result(3, "A"), result(1, "C")]
            assert grade_sheet(sheet, STUDENTS) == [("Bo", "B"), ("Cy", "A"), ("Ana", "C")]


        def test_student_who_left():
            sheet = [result(3, "A"), result(9, "D")]
            assert grade_sheet(sheet, STUDENTS) == [("Cy", "A"), ("Left the school", "D")]
      `,
    },
    verdict: 'reject',
    culprit: 'return dict(zip(ids, (student.name for student in found)))',
    also: ['found = students.fetch_many(ids)'],
    proof: {
      setup: code`
        from school.grades import grade_sheet
        from school.students import Student, StudentStore
        students = StudentStore([Student(1, "Ana"), Student(2, "Bo")])
        sheet = [{"student_id": 9, "grade": "D"}, {"student_id": 1, "grade": "A"}]
      `,
      call: 'grade_sheet(sheet, students)',
      want: "[('Left the school', 'D'), ('Ana', 'A')]",
      got: "[('Ana', 'D'), ('Left the school', 'A')]",
    },
    fix: [
      {
        find: 'dict(zip(ids, (student.name for student in found)))',
        put: '{student.id: student.name for student in found}',
      },
    ],
    why: '`fetch_many` does not include students who left, so its list is shorter than `ids`, and every name after the gap moves up by one. A teacher sees Ana next to a D that is not hers. In the test the student who left comes last, so no name comes after the gap.',
    theme: 'data',
    rating: 1350,
  },
  {
    id: 'bank-statement-import',
    title: 'Import bank statements',
    ask: 'Read the statement the bank sends, a CSV file whose first line is `day;text;amount`. The books are kept in whole cents and have to match the bank to the cent. Amounts look like `19.99` or `-4.35`, always with two decimals and always under a million.',
    claim: 'Added `read_statement`, which reads the file with the `csv` module and gives one `Entry` per row. `to_cents` converts the amounts on the way in, so nothing after it deals with decimals.',
    path: 'books/statement.py',
    before: code`
      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Entry:
          day: str
          text: str
          cents: int


      def balance(entries):
          """What the entries add up to, in cents."""
          return sum(entry.cents for entry in entries)
    `,
    after: code`
      import csv
      import io
      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Entry:
          day: str
          text: str
          cents: int


      def to_cents(amount):
          """An amount as the bank writes it, in whole cents: "12.50" is 1250."""
          return round(float(amount) * 100)


      def read_statement(text):
          """The entries of a statement, in the order the bank lists them."""
          rows = csv.DictReader(io.StringIO(text), delimiter=";")
          return [Entry(row["day"], row["text"], to_cents(row["amount"])) for row in rows]


      def balance(entries):
          """What the entries add up to, in cents."""
          return sum(entry.cents for entry in entries)
    `,
    tests: {
      path: 'tests/test_statement.py',
      text: code`
        from books.statement import Entry, balance, read_statement

        MARCH = "day;text;amount\n2026-03-02;Office chair;-180.50\n2026-03-04;Invoice 118;1200.00\n"


        def test_entries_are_in_cents():
            assert read_statement(MARCH) == [
                Entry("2026-03-02", "Office chair", -18050),
                Entry("2026-03-04", "Invoice 118", 120000),
            ]


        def test_balance():
            assert balance(read_statement(MARCH)) == 101950


        def test_quiet_month():
            assert read_statement("day;text;amount\n") == []
      `,
    },
    verdict: 'merge',
    proof: {
      setup: 'from books.statement import to_cents',
      call: '[to_cents(text) for text in ("0.29", "-4.35", "999999.99")]',
      want: '[29, -435, 99999999]',
      got: '[29, -435, 99999999]',
    },
    why: 'The doubt is the float: `0.29 * 100` gives 28.999999999999996, and `int` would cut that to 28. `round` goes to the nearest whole number instead. Under a million the error is millions of times smaller than half a cent, so every amount lands on the right cent.',
    theme: 'money',
    rating: 1350,
  },
  {
    id: 'article-links-accents',
    title: 'Plain letters in article links',
    ask: 'Accented letters get lost in the links of our Spanish articles. `Piña colada` has to give `pina-colada` instead of `pi-a-colada`. Links are worked out from the title every time, and a title without accents has to keep the link it has now.',
    claim: '`plain_letters` splits the accents off with `unicodedata` and drops them before the link is built, so `ñ` ends up as `n`.',
    path: 'blog/links.py',
    before: code`
      import re


      def link_name(title):
          """The last part of the address of an article, made from its title."""
          return re.sub("[^a-z0-9]+", "-", title.lower())


      def find(articles, name):
          """The article a link points to, or None when there is no such article."""
          for article in articles:
              if link_name(article["title"]) == name:
                  return article
          return None
    `,
    after: code`
      import re
      import unicodedata


      def plain_letters(text):
          """The text without accents: é becomes e."""
          parts = unicodedata.normalize("NFD", text)
          return "".join(char for char in parts if not unicodedata.combining(char))


      def link_name(title):
          """The last part of the address of an article, made from its title."""
          words = plain_letters(title).lower()
          return re.sub("[^a-z0-9]+", "-", words).strip("-")


      def find(articles, name):
          """The article a link points to, or None when there is no such article."""
          for article in articles:
              if link_name(article["title"]) == name:
                  return article
          return None
    `,
    tests: {
      path: 'tests/test_links.py',
      text: code`
        from blog.links import find, link_name


        def test_accents_become_plain_letters():
            assert link_name("Plátanos con limón") == "platanos-con-limon"


        def test_plain_title_keeps_its_link():
            assert link_name("10 easy soups") == "10-easy-soups"


        def test_find():
            articles = [{"id": 1, "title": "10 easy soups"}, {"id": 2, "title": "Piña colada"}]
            assert find(articles, "pina-colada")["id"] == 2
      `,
    },
    verdict: 'reject',
    culprit: '.strip("-")',
    proof: {
      setup: 'from blog.links import link_name',
      call: 'link_name("What now?")',
      want: "'what-now-'",
      got: "'what-now'",
    },
    fix: [{ find: '.strip("-")', put: '' }],
    why: 'Nobody asked for the trim, and Rook does not mention it. The question mark in `What now?` turns into a hyphen, so that article has had the link `what-now-` all along, and now it gets `what-now`. Every link people have shared to a title that ends in a question mark stops working.',
    theme: 'scope',
    rating: 1300,
  },
  {
    id: 'member-discount',
    title: 'Take the member discount off sale prices',
    ask: 'Members get a few percent off, and that comes off the sale price. The badge on a product card shows how far the price they pay is below the list price, in whole percent.',
    claim: '`offer_for` takes the member discount and applies it after the sale. The card shows members their own price and badge.',
    path: 'shop/offers.py',
    before: code`
      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Product:
          name: str
          list_price: int
          sale_percent: int = 0


      @dataclass(frozen=True)
      class Offer:
          price: int
          badge: int


      def offer_for(product):
          """The price in cents, rounded down, and the percentage on the badge."""
          price = product.list_price * (100 - product.sale_percent) // 100
          return Offer(price, badge=product.sale_percent)


      def card(product):
          """The text on a product card."""
          offer = offer_for(product)
          text = f"{product.name} {offer.price / 100:.2f}"
          return f"{text} (-{offer.badge}%)" if offer.badge else text
    `,
    after: code`
      from dataclasses import dataclass


      @dataclass(frozen=True)
      class Product:
          name: str
          list_price: int
          sale_percent: int = 0


      @dataclass(frozen=True)
      class Offer:
          price: int
          badge: int


      def offer_for(product, member_percent=0):
          """The price in cents, rounded down, and the percentage on the badge."""
          price = product.list_price * (100 - product.sale_percent) // 100
          price = price * (100 - member_percent) // 100
          return Offer(price, badge=product.sale_percent + member_percent)


      def card(product, member_percent=0):
          """The text on a product card."""
          offer = offer_for(product, member_percent)
          text = f"{product.name} {offer.price / 100:.2f}"
          return f"{text} (-{offer.badge}%)" if offer.badge else text
    `,
    tests: {
      path: 'tests/test_offers.py',
      text: code`
        from shop.offers import Product, card, offer_for


        def test_member_discount_comes_off_the_sale_price():
            assert offer_for(Product("Lamp", 10000, 30), member_percent=10).price == 6300


        def test_card_for_a_member():
            assert card(Product("Mug", 1200), member_percent=10) == "Mug 10.80 (-10%)"


        def test_card_without_discounts():
            assert card(Product("Mug", 1200)) == "Mug 12.00"
      `,
    },
    verdict: 'reject',
    culprit: 'badge=product.sale_percent + member_percent',
    proof: {
      setup: 'from shop.offers import Product, card',
      call: 'card(Product("Lamp", 10000, sale_percent=30), member_percent=10)',
      want: "'Lamp 63.00 (-37%)'",
      got: "'Lamp 63.00 (-40%)'",
    },
    fix: [
      {
        find: 'badge=product.sale_percent + member_percent',
        put: 'badge=(product.list_price - price) * 100 // product.list_price',
      },
    ],
    why: 'Ten percent of the sale price is less than ten percent of the list price. A lamp of 100.00 on sale for 70.00 costs a member 63.00, which is 37 percent off, and the card says 40. Shoppers are promised a discount they do not get.',
    theme: 'money',
    rating: 1100,
  },
  {
    id: 'pantry-shopping-list',
    title: 'Leave out what is already in the pantry',
    ask: 'The shopping list for the week ignores what is already at home. Take the pantry into account. The list shows what has to be bought and how much of it, and nothing else.',
    claim: '`shopping_list` takes the pantry as well and subtracts it from what the recipes need. The list is still sorted by name.',
    path: 'meals/week.py',
    before: code`
      from collections import Counter


      def needed(recipes):
          """{ingredient: amount} for all the recipes together."""
          total = Counter()
          for recipe in recipes:
              total.update(recipe["ingredients"])
          return total


      def shopping_list(recipes):
          """(ingredient, amount) pairs to buy, by name."""
          return sorted(needed(recipes).items())


      def week_page(home):
          """The page for one week. \`home\` has the recipes and the pantry of a household."""
          return {
              "meals": [recipe["name"] for recipe in home["recipes"]],
              "to_buy": shopping_list(home["recipes"]),
          }
    `,
    after: code`
      from collections import Counter


      def needed(recipes):
          """{ingredient: amount} for all the recipes together."""
          total = Counter()
          for recipe in recipes:
              total.update(recipe["ingredients"])
          return total


      def shopping_list(recipes, pantry):
          """(ingredient, amount) pairs to buy, by name. \`pantry\` is {ingredient: amount}."""
          to_buy = needed(recipes) - Counter(pantry)
          return sorted(to_buy.items())


      def week_page(home):
          """The page for one week. \`home\` has the recipes and the pantry of a household."""
          return {
              "meals": [recipe["name"] for recipe in home["recipes"]],
              "to_buy": shopping_list(home["recipes"], home["pantry"]),
          }
    `,
    tests: {
      path: 'tests/test_week.py',
      text: code`
        from meals.week import shopping_list, week_page

        PANCAKES = {"name": "Pancakes", "ingredients": {"egg": 3, "flour": 250, "milk": 500}}
        OMELETTE = {"name": "Omelette", "ingredients": {"egg": 4, "butter": 20}}


        def test_pantry_comes_off():
            pantry = {"egg": 2, "flour": 100}
            assert shopping_list([PANCAKES], pantry) == [("egg", 1), ("flour", 150), ("milk", 500)]


        def test_week_page():
            page = week_page({"recipes": [PANCAKES, OMELETTE], "pantry": {"milk": 200}})
            assert page["meals"] == ["Pancakes", "Omelette"]
            assert page["to_buy"] == [("butter", 20), ("egg", 7), ("flour", 250), ("milk", 300)]
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from meals.week import shopping_list
        cake = {"name": "Cake", "ingredients": {"egg": 3, "flour": 200}}
      `,
      call: 'shopping_list([cake], {"egg": 1, "flour": 500, "salt": 90})',
      want: "[('egg', 2)]",
      got: "[('egg', 2)]",
    },
    why: 'It looks as if flour would end up on the list at -300 and salt at -90. The minus sign between two `Counter` objects keeps only what is above zero, so both are left out. It is the `subtract` method that keeps negative amounts.',
    theme: 'data',
    rating: 1250,
  },
  {
    id: 'signup-form-rules',
    title: 'Put the sign-up checks in a table',
    ask: 'Every new field in the sign-up form means another copied block in `is_valid`. Put the checks in a table. Nothing may change for the people who fill in the form.',
    claim: 'The checks are rows in `RULES` now, and `is_valid` goes through them. A new field takes one line, and the messages are word for word the same.',
    path: 'accounts/signup.py',
    before: code`
      class SignupForm:
          """What somebody typed into the sign-up form, and what is wrong with it."""

          def __init__(self, values):
              self.values = values
              self.errors = {}

          def is_valid(self):
              """Check the form. The page shows \`errors\` next to the fields."""
              valid = True
              if not self.values["name"].strip():
                  self.errors["name"] = "Tell us your name"
                  valid = False
              if "@" not in self.values["email"]:
                  self.errors["email"] = "This address has no @"
                  valid = False
              if len(self.values["password"]) < 12:
                  self.errors["password"] = "Use 12 characters or more"
                  valid = False
              return valid
    `,
    after: code`
      RULES = [
          ("name", lambda text: text.strip() != "", "Tell us your name"),
          ("email", lambda text: "@" in text, "This address has no @"),
          ("password", lambda text: len(text) >= 12, "Use 12 characters or more"),
      ]


      class SignupForm:
          """What somebody typed into the sign-up form, and what is wrong with it."""

          def __init__(self, values):
              self.values = values
              self.errors = {}

          def is_valid(self):
              """Check the form. The page shows \`errors\` next to the fields."""
              valid = True
              for rule in RULES:
                  valid = valid and self._passes(*rule)
              return valid

          def _passes(self, field, accepts, message):
              """Check one field, and keep the message for the page when it is wrong."""
              if accepts(self.values[field]):
                  return True
              self.errors[field] = message
              return False
    `,
    tests: {
      path: 'tests/test_signup.py',
      text: code`
        from accounts.signup import SignupForm

        GOOD = {"name": "Ana", "email": "ana@example.com", "password": "correct horse"}


        def test_good_form():
            form = SignupForm(GOOD)
            assert form.is_valid() is True
            assert form.errors == {}


        def test_every_field_has_its_message():
            for field, text in [("name", " "), ("email", "ana"), ("password", "short")]:
                form = SignupForm({**GOOD, field: text})
                assert form.is_valid() is False
                assert list(form.errors) == [field]
      `,
    },
    verdict: 'reject',
    culprit: 'valid = valid and self._passes(*rule)',
    proof: {
      setup: code`
        from accounts.signup import SignupForm
        form = SignupForm({"name": "", "email": "ana", "password": "1234"})
        form.is_valid()
      `,
      call: 'list(form.errors)',
      want: "['name', 'email', 'password']",
      got: "['name']",
    },
    fix: [{ find: 'valid = valid and self._passes(*rule)', put: 'valid = self._passes(*rule) and valid' }],
    why: 'Once the left side of `and` is false, Python skips the right side. After the first field that fails, `_passes` is not called again, so the later fields get no message. Somebody with three mistakes fixes the name, presses the button, hears about the email, and goes around once more for the password. The old code checked every field each time.',
    theme: 'scope',
    rating: 1400,
  },
  {
    id: 'home-page-top-songs',
    title: 'Show the top ten songs on the home page',
    ask: 'The home page should show the ten most played songs, so `plays_by_song` needs an optional `limit`. The royalty run calls the same function and still has to get every song.',
    claim: 'Added `limit` to `plays_by_song` and cut the rows to it after sorting. The home page asks for ten.',
    path: 'music/charts.py',
    before: code`
      from collections import Counter


      def plays_by_song(plays):
          """(song, plays) pairs, most played first."""
          total = Counter(play["song"] for play in plays)
          return sorted(total.items(), key=lambda row: (-row[1], row[0]))


      def home_page(plays):
          """The chart on the home page."""
          return [f"{song} ({count})" for song, count in plays_by_song(plays)]
    `,
    after: code`
      from collections import Counter

      CHART_ROWS = 10


      def plays_by_song(plays, limit=None):
          """(song, plays) pairs, most played first, at most \`limit\` of them."""
          total = Counter(play["song"] for play in plays)
          rows = sorted(total.items(), key=lambda row: (-row[1], row[0]))
          return rows[:limit]


      def home_page(plays):
          """The chart on the home page."""
          rows = plays_by_song(plays, limit=CHART_ROWS)
          return [f"{song} ({count})" for song, count in rows]
    `,
    context: {
      path: 'royalties/run.py',
      text: code`
        from music.charts import plays_by_song


        def royalty_lines(plays):
            """One line per song. The writers are paid from this file."""
            return [f"{song};{count}" for song, count in plays_by_song(plays)]
      `,
    },
    tests: {
      path: 'tests/test_charts.py',
      text: code`
        from music.charts import home_page, plays_by_song


        def test_limit_keeps_the_most_played():
            plays = [{"song": song} for song in ["Tide", "Ember", "Tide", "Moss", "Ember", "Tide"]]
            assert plays_by_song(plays, limit=2) == [("Tide", 3), ("Ember", 2)]


        def test_home_page_has_ten_rows():
            plays = [{"song": f"Song {n}"} for n in range(25)]
            assert len(home_page(plays)) == 10
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from royalties.run import royalty_lines
        plays = [{"song": f"Song {n}"} for n in range(25)]
      `,
      call: 'len(royalty_lines(plays))',
      want: '25',
      got: '25',
    },
    why: 'The royalty run leaves `limit` out, so the last line works as `rows[:None]`, and nothing checks for `None`. Nothing has to: a slice that ends at `None` runs to the end of the list. The writers of all 25 songs still get paid.',
    theme: 'scope',
    rating: 950,
  },
  {
    id: 'credit-note-tax',
    title: 'Round sales tax to whole cents',
    ask: 'Invoices show sales tax like 16.5 cents. The tax on a line has to be a whole number of cents, with half a cent going up. A credit note repeats the invoice with negative quantities, and the two together have to come to zero.',
    claim: 'Added `nearest`, which rounds with whole numbers only, so no float gets into an invoice. `tax` uses it for every line, and the total adds up the rounded amounts.',
    path: 'invoices/tax.py',
    before: code`
      from dataclasses import dataclass, replace


      @dataclass(frozen=True)
      class Line:
          item: str
          quantity: int
          price: int
          """Cents for one, before tax."""


      def credit(lines):
          """The lines of a credit note: the same ones with negative quantities."""
          return [replace(line, quantity=-line.quantity) for line in lines]


      def tax(line, rate):
          """The tax on a line in cents. A rate of 825 is 8.25 percent."""
          return line.quantity * line.price * rate / 10000


      def total(lines, rate):
          """What an invoice comes to in cents, tax included."""
          return sum(line.quantity * line.price + tax(line, rate) for line in lines)
    `,
    after: code`
      from dataclasses import dataclass, replace


      @dataclass(frozen=True)
      class Line:
          item: str
          quantity: int
          price: int
          """Cents for one, before tax."""


      def credit(lines):
          """The lines of a credit note: the same ones with negative quantities."""
          return [replace(line, quantity=-line.quantity) for line in lines]


      def nearest(amount, unit):
          """\`amount / unit\` as a whole number, with halves going up."""
          return (amount + unit // 2) // unit


      def tax(line, rate):
          """The tax on a line in whole cents. A rate of 825 is 8.25 percent."""
          return nearest(line.quantity * line.price * rate, 10000)


      def total(lines, rate):
          """What an invoice comes to in cents, tax included."""
          return sum(line.quantity * line.price + tax(line, rate) for line in lines)
    `,
    tests: {
      path: 'tests/test_tax.py',
      text: code`
        from invoices.tax import Line, credit, tax, total

        OFFICE = [Line("Desk", 1, 24900), Line("Lamp", 2, 4530)]


        def test_half_a_cent_goes_up():
            assert tax(Line("Tea", 1, 200), 825) == 17


        def test_total_includes_the_tax():
            assert total(OFFICE, 825) == 36761


        def test_credit_note():
            assert total(credit(OFFICE), 825) == -36761
      `,
    },
    verdict: 'reject',
    culprit: 'return (amount + unit // 2) // unit',
    also: ['with halves going up', 'return nearest(line.quantity * line.price * rate, 10000)'],
    proof: {
      setup: code`
        from invoices.tax import Line, credit, total
        invoice = [Line("Tea", 1, 200)]
      `,
      call: 'total(invoice, 825) + total(credit(invoice), 825)',
      want: '0',
      got: '1',
    },
    fix: [
      {
        find: 'return (amount + unit // 2) // unit',
        put: 'whole = (abs(amount) + unit // 2) // unit\n    return whole if amount >= 0 else -whole',
      },
    ],
    why: 'Below zero, up means toward zero, so the tax on a tea for 2.00 is 17 cents on the invoice and only 16 on the credit note. The sale is credited in full, and the customer still gets a reminder for one cent. The credit note in the tests has no line that lands on half a cent.',
    theme: 'money',
    rating: 1650,
  },
  {
    id: 'activity-page-days',
    title: 'Shorten the activity page',
    ask: '`activity_page` collects its lines in a dictionary first and turns that into a list afterwards. Make it shorter. The page must not change: one heading for each day, with the lines of that day under it.',
    claim: '`groupby` from the standard library puts the events of a day together, so the dictionary is gone. Two small helpers make the day and the line.',
    path: 'projects/activity.py',
    before: code`
      def activity_page(project):
          """[(day, lines), ...] for the activity page of a project."""
          days = {}
          for event in project.timeline():
              day = event.at.strftime("%Y-%m-%d")
              if day not in days:
                  days[day] = []
              days[day].append(f"{event.at:%H:%M} {event.who} {event.what}")
          page = []
          for day, lines in days.items():
              page.append((day, lines))
          return page
    `,
    after: code`
      from itertools import groupby


      def day_of(event):
          return event.at.strftime("%Y-%m-%d")


      def line_for(event):
          return f"{event.at:%H:%M} {event.who} {event.what}"


      def activity_page(project):
          """[(day, lines), ...] for the activity page of a project."""
          return [
              (day, [line_for(event) for event in events])
              for day, events in groupby(project.timeline(), key=day_of)
          ]
    `,
    context: {
      path: 'projects/project.py',
      text: code`
        from dataclasses import dataclass
        from datetime import datetime


        @dataclass(frozen=True)
        class Event:
            at: datetime  # UTC
            who: str
            what: str


        class Project:
            def __init__(self, name):
                self.name = name
                self._events = []

            def record(self, event):
                """Keep an event. A phone that was offline sends its events late."""
                self._events.append(event)

            def timeline(self):
                """Every event, newest first."""
                return sorted(self._events, key=lambda event: event.at, reverse=True)
      `,
    },
    tests: {
      path: 'tests/test_activity.py',
      text: code`
        from datetime import datetime

        from projects.activity import activity_page
        from projects.project import Event, Project


        def test_days_and_lines():
            garden = Project("Garden")
            garden.record(Event(datetime(2026, 3, 2, 9, 30), "Ana", "opened the project"))
            garden.record(Event(datetime(2026, 3, 2, 14, 5), "Bo", "added a plan"))
            garden.record(Event(datetime(2026, 3, 3, 8, 0), "Ana", "moved the pond"))
            assert activity_page(garden) == [
                ("2026-03-03", ["08:00 Ana moved the pond"]),
                ("2026-03-02", ["14:05 Bo added a plan", "09:30 Ana opened the project"]),
            ]


        def test_new_project():
            assert activity_page(Project("Garden")) == []
      `,
    },
    verdict: 'merge',
    proof: {
      setup: code`
        from datetime import datetime
        from projects.activity import activity_page
        from projects.project import Event, Project
        garden = Project("Garden")
        for day, hour in [(2, 9), (3, 8), (2, 17)]:
            garden.record(Event(datetime(2026, 3, day, hour), "Ana", "added a photo"))
      `,
      call: '[day for day, lines in activity_page(garden)]',
      want: "['2026-03-03', '2026-03-02']",
      got: "['2026-03-03', '2026-03-02']",
    },
    why: '`groupby` only puts neighbors together, so a day that comes up in two places would get two headings. Events do arrive late, but `timeline` sorts them by time before it hands them out. The events of one day are always next to each other, and nothing has to be sorted here.',
    theme: 'scope',
    rating: 1400,
  },
  {
    id: 'shared-document-library',
    title: 'Follow the share list in the document library',
    ask: 'A document is open to the whole company until its owner shares it with somebody. From then on, only the owner and the people on the list can open it. The library has to show each person what they can open.',
    claim: 'Added `can_open`, and the library now filters by it. The page is still sorted by title.',
    path: 'docs/access.py',
    before: code`
      def can_edit(document, person):
          """Only the owner changes a document."""
          return person == document.owner


      def library(documents):
          """The titles on the library page, by name."""
          return sorted(document.title for document in documents)
    `,
    after: code`
      def can_edit(document, person):
          """Only the owner changes a document."""
          return person == document.owner


      def can_open(document, person):
          """Whether \`person\` may open the document."""
          if not document.readers:
              return True
          return person == document.owner or person in document.readers


      def library(documents, person):
          """The titles on the library page of one person, by name."""
          return sorted(document.title for document in documents if can_open(document, person))
    `,
    context: {
      path: 'docs/document.py',
      text: code`
        from dataclasses import dataclass


        @dataclass
        class Document:
            title: str
            owner: str
            readers: set[str] | None = None
            """Who can open it besides the owner."""

            def share(self, person):
                if self.readers is None:
                    self.readers = set()
                self.readers.add(person)

            def unshare(self, person):
                self.readers.discard(person)
      `,
    },
    tests: {
      path: 'tests/test_access.py',
      text: code`
        from docs.access import can_open, library
        from docs.document import Document


        def test_open_until_it_is_shared():
            assert can_open(Document("Handbook", owner="ana"), "cy")


        def test_shared_with_one_person():
            budget = Document("Budget", owner="ana")
            budget.share("bo")
            assert [can_open(budget, name) for name in ("ana", "bo", "cy")] == [True, True, False]


        def test_library():
            budget = Document("Budget", owner="ana", readers={"bo"})
            handbook = Document("Handbook", owner="ana")
            assert library([handbook, budget], "bo") == ["Budget", "Handbook"]
            assert library([handbook, budget], "cy") == ["Handbook"]
      `,
    },
    verdict: 'reject',
    culprit: 'if not document.readers:',
    proof: {
      setup: code`
        from docs.access import can_open
        from docs.document import Document
        review = Document("Pay review", owner="ana")
        review.share("bo")
        review.unshare("bo")
      `,
      call: 'can_open(review, "cy")',
      want: 'False',
      got: 'True',
    },
    fix: [{ find: 'if not document.readers:', put: 'if document.readers is None:' }],
    why: 'Taking the last person off the list leaves an empty set, not `None`, and `not` treats the two the same. A pay review that was shared with one colleague and then taken back is suddenly open to the whole company.',
    theme: 'data',
    rating: 1200,
  },
  {
    id: 'poll-percentages',
    title: 'Make poll percentages add up to 100',
    ask: 'Poll results are shown in whole percent, and after rounding they often add up to 99 or 101. Once somebody has voted they have to add up to 100, and an option nobody picked shows 0.',
    claim: 'Every share is rounded down first. The points that are missing after that go to the options that lost the most to rounding.',
    path: 'polls/results.py',
    before: code`
      def percentages(votes):
          """{option: percent} for the bars under a poll. \`votes\` is {option: count}."""
          total = sum(votes.values())
          if total == 0:
              return dict.fromkeys(votes, 0)
          return {option: round(100 * count / total) for option, count in votes.items()}


      def bars(votes):
          """One line of text per option, in the order of the poll."""
          return [f"{option}: {share}%" for option, share in percentages(votes).items()]
    `,
    after: code`
      def percentages(votes):
          """{option: percent} for the bars under a poll. \`votes\` is {option: count}."""
          total = sum(votes.values())
          if total == 0:
              return dict.fromkeys(votes, 0)
          shares = {option: 100 * count // total for option, count in votes.items()}
          lost = {option: 100 * count % total for option, count in votes.items()}
          missing = 100 - sum(shares.values())
          for option in sorted(lost, key=lost.get, reverse=True)[:missing]:
              shares[option] += 1
          return shares


      def bars(votes):
          """One line of text per option, in the order of the poll."""
          return [f"{option}: {share}%" for option, share in percentages(votes).items()]
    `,
    tests: {
      path: 'tests/test_results.py',
      text: code`
        from polls.results import bars, percentages


        def test_adds_up_to_100():
            assert sum(percentages({"Mon": 1, "Tue": 1, "Wed": 1}).values()) == 100


        def test_the_point_goes_where_most_was_lost():
            shares = percentages({"Pizza": 4, "Sushi": 2, "Tacos": 1})
            assert shares == {"Pizza": 57, "Sushi": 29, "Tacos": 14}


        def test_nobody_has_voted():
            assert bars({"Yes": 0, "No": 0}) == ["Yes: 0%", "No: 0%"]
      `,
    },
    verdict: 'merge',
    proof: {
      setup: 'from polls.results import percentages',
      call: 'percentages({"Mon": 0, "Tue": 1, "Wed": 1, "Thu": 1})',
      want: "{'Mon': 0, 'Tue': 34, 'Wed': 33, 'Thu': 33}",
      got: "{'Mon': 0, 'Tue': 34, 'Wed': 33, 'Thu': 33}",
    },
    why: 'The worry is a spare point for an option without votes. Such an option lost nothing to rounding, so it sorts last. The others lost less than one point each, so there are always fewer points to hand out than options that lost something, and the loop stops before it gets to a zero.',
    theme: 'money',
    rating: 1700,
  },
  {
    id: 'monthly-phone-bill',
    title: 'Bill a month of calls faster',
    ask: 'Billing a month of 2 million calls takes hours, because every call searches a list of 4,000 tariffs. Look the tariffs up faster. What a customer pays must not change.',
    claim: '`bill` puts the tariffs in a dictionary once and looks every call up in it, instead of searching the list each time. A call without a tariff still raises `NoTariff`.',
    path: 'phone/bill.py',
    before: code`
      from dataclasses import dataclass


      class NoTariff(Exception):
          pass


      @dataclass(frozen=True)
      class Call:
          country: str
          kind: str
          minutes: int


      def _tariff_for(call, tariffs):
          for tariff in tariffs:
              if tariff.country == call.country and tariff.kind == call.kind:
                  return tariff
          raise NoTariff(f"{call.kind} in {call.country}")


      def bill(calls, tariffs):
          """What a month of calls costs one customer, in cents."""
          total = 0
          for call in calls:
              total += call.minutes * _tariff_for(call, tariffs).cents
          return total
    `,
    after: code`
      from dataclasses import dataclass


      class NoTariff(Exception):
          pass


      @dataclass(frozen=True)
      class Call:
          country: str
          kind: str
          minutes: int


      def bill(calls, tariffs):
          """What a month of calls costs one customer, in cents."""
          cents = {(tariff.country, tariff.kind): tariff.cents for tariff in tariffs}
          total = 0
          for call in calls:
              if (call.country, call.kind) not in cents:
                  raise NoTariff(f"{call.kind} in {call.country}")
              total += call.minutes * cents[call.country, call.kind]
          return total
    `,
    context: {
      path: 'phone/tariffs.py',
      text: code`
        from dataclasses import dataclass


        @dataclass(frozen=True)
        class Tariff:
            country: str
            kind: str
            cents: int
            """For one minute."""


        def tariffs_for(deals, standard):
            """The tariffs of one customer: the deals we made with them, then the standard ones."""
            return [*deals, *standard]
      `,
    },
    tests: {
      path: 'tests/test_bill.py',
      text: code`
        import pytest

        from phone.bill import Call, NoTariff, bill
        from phone.tariffs import Tariff, tariffs_for

        STANDARD = [
            Tariff("US", "landline", 2),
            Tariff("US", "mobile", 6),
            Tariff("Peru", "mobile", 30),
        ]


        def test_standard_tariffs():
            calls = [Call("US", "landline", 40), Call("Peru", "mobile", 3)]
            assert bill(calls, tariffs_for([], STANDARD)) == 170


        def test_a_deal():
            tariffs = tariffs_for([Tariff("Peru", "landline", 9)], STANDARD)
            assert bill([Call("Peru", "landline", 10)], tariffs) == 90


        def test_no_tariff():
            with pytest.raises(NoTariff):
                bill([Call("Chad", "mobile", 1)], tariffs_for([], STANDARD))
      `,
    },
    verdict: 'reject',
    culprit: 'cents = {(tariff.country, tariff.kind): tariff.cents for tariff in tariffs}',
    proof: {
      setup: code`
        from phone.bill import Call, bill
        from phone.tariffs import Tariff, tariffs_for
        deal, standard = Tariff("Peru", "mobile", 12), Tariff("Peru", "mobile", 30)
        tariffs = tariffs_for([deal], [standard])
      `,
      call: 'bill([Call("Peru", "mobile", 10)], tariffs)',
      want: '120',
      got: '300',
    },
    fix: [{ find: 'for tariff in tariffs}', put: 'for tariff in reversed(tariffs)}' }],
    why: 'A customer with a deal has two tariffs for the same kind of call, and the deal comes first. The old search stopped at the first match, while a dictionary keeps the last one it is given. Ten minutes to Peru are billed at 3.00 instead of the 1.20 that was agreed.',
    theme: 'data',
    rating: 1500,
  },
]
