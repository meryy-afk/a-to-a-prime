/**
 * Glossary (#/glossary): English term, a one-line definition, the Russian term
 * and the Kazakh term. The Russian and Kazakh words come only from the
 * textbook's "Terminology" boxes; nothing is invented. Entries marked for
 * checking were partly unreadable and must be checked against the book.
 * The fonts were checked for the Kazakh letters ә ғ қ ң ө ұ ү һ і.
 */
import { useMemo, useState } from 'react';
import { TERMS } from '../content/terms';
import p from './Page.module.css';
import g from './glossary.module.css';

export default function Glossary() {
  const [query, setQuery] = useState('');
  const [onlyBook, setOnlyBook] = useState(false);
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TERMS.filter((t) => (!onlyBook || t.textbook) && (!q || [t.en, t.definition, t.ru ?? '', t.kk ?? ''].some((x) => x.toLowerCase().includes(q))));
  }, [query, onlyBook]);

  return (
    <div className={p.page}>
      <div className={p.column}>
        <h1>Glossary</h1>
        <p className={p.lede}>
          The words of chapter 2 in English, with the Russian and Kazakh terms from the textbook's “Terminology” boxes.
        </p>
      </div>
      <div className={g.tools}>
        <label className={g.search}>
          <span className={g.searchLabel}>Find a word</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="for example: dilation, поворот" />
        </label>
        <label className={g.check}>
          <input type="checkbox" checked={onlyBook} onChange={(e) => setOnlyBook(e.target.checked)} />
          Only the textbook's Terminology words
        </label>
      </div>
      <div className={g.wrap}>
        <table className={g.table}>
          <thead>
            <tr>
              <th scope="col">English</th>
              <th scope="col">Meaning</th>
              <th scope="col">Russian</th>
              <th scope="col">Kazakh</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id}>
                <th scope="row">{t.en}</th>
                <td>{t.definition}</td>
                <td lang="ru">{t.ru ?? <span className={g.none}>not in the list</span>}</td>
                <td lang="kk">
                  {t.kk ?? (t.check ? null : <span className={g.none}>not in the list</span>)}
                  {t.check && (
                    <span className={g.flag} lang="en">
                      {t.kk ? ' check in the textbook (partly unreadable)' : 'unreadable in the scan: check in the textbook'}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className={g.empty}>No word matches “{query}”.</p>}
      </div>
      <p className={g.note}>
        The Russian and Kazakh words are taken from the textbook's Terminology boxes. Words marked “check” were partly
        unreadable in the copy used to build this list; the textbook itself is the final authority.
      </p>
    </div>
  );
}
