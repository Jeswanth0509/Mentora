/**
 * Original sample study material for demos and tests (nothing copied from textbooks).
 * Two different 10-page documents, one topic per page, so page references are easy to verify by eye.
 * Used by `npm run sample:pdf` and by the acceptance tests.
 */
export interface SamplePage {
  title: string
  body: string
}

export const OS_NOTES: SamplePage[] = [
  { title: 'Processes and threads', body: 'A process is a running program with its own address space, open files and a process control block that the operating system keeps for it. A thread is a unit of execution inside a process. Threads of the same process share the heap and global data but each has its own stack and registers. Creating a thread is cheaper than creating a process because less state must be set up.' },
  { title: 'CPU scheduling', body: 'The scheduler decides which ready process receives the CPU next. Round robin gives each process a fixed time quantum and rotates through the queue, which keeps response time fair. Shortest job first minimises the average waiting time when burst lengths are known, but long jobs may starve if short jobs keep arriving. Priority scheduling can use aging to raise the priority of processes that have waited a long time.' },
  { title: 'Synchronization', body: 'A race condition occurs when the result of a computation depends on the order in which threads access shared data. A critical section is the code that touches shared data and must not run in two threads at once. A mutex lock allows only one thread inside the critical section. A semaphore keeps a counter, so it can limit access to a pool of identical resources and can also signal between threads.' },
  { title: 'Deadlock', body: 'Deadlock needs four conditions at the same time: mutual exclusion, hold and wait, no preemption and circular wait. Breaking any one of them prevents deadlock. Requiring a process to request all resources at once removes hold and wait. Ordering the resources and always requesting them in that order removes circular wait. Detection builds a wait-for graph and looks for a cycle among the processes.' },
  { title: 'Memory management basics', body: 'Contiguous allocation gives each process one block of memory, which leads to external fragmentation when free space is scattered in small holes. Internal fragmentation is wasted space inside an allocated block. Compaction moves processes together to merge the holes but costs time. First fit, best fit and worst fit are strategies for choosing which hole receives a new process.' },
  { title: 'Paging', body: 'Paging divides physical memory into fixed-size frames and the logical address space into pages of the same size. The page table maps each page number to a frame number, and the offset inside the page is unchanged. Because frames can be anywhere, external fragmentation disappears. A translation lookaside buffer caches recent page table entries so most address translations avoid a second memory access.' },
  { title: 'Virtual memory and page faults', body: 'Demand paging loads a page only when a process first touches it. If the page table marks a page as not present, the hardware raises a page fault. The operating system finds a free frame, reads the page from disk, updates the page table and restarts the instruction that faulted. When no frame is free, a page replacement policy such as least recently used chooses a victim page to evict.' },
  { title: 'File systems', body: 'A file system stores data in blocks and keeps metadata about each file in an inode, including its size, owner, permissions and block pointers. Directories are special files that map names to inode numbers. Contiguous, linked and indexed allocation trade off sequential speed, random access and wasted space. A journal records planned changes first so the file system can recover after a crash.' },
  { title: 'Disk scheduling', body: 'A disk head must move to the right track before a block can be read, and that seek time dominates the cost. First come first served is simple but wanders across the disk. Shortest seek time first reduces head movement but can starve distant requests. The SCAN algorithm sweeps the head from one end of the disk to the other, serving requests on the way, which gives a more even wait.' },
  { title: 'Input, output and interrupts', body: 'Devices signal the processor with interrupts, and the interrupt handler runs a short routine before the interrupted program resumes. Polling instead checks the device status repeatedly and wastes processor time. Direct memory access lets a controller move a whole block between a device and memory without the processor copying each byte, and it interrupts only when the transfer is complete.' },
]

export const DB_NOTES: SamplePage[] = [
  { title: 'The relational model', body: 'A relation is a table whose rows are tuples and whose columns are attributes. A primary key uniquely identifies each row and may not be null. A foreign key is an attribute that refers to the primary key of another table and keeps the two tables consistent. Referential integrity means a foreign key value must either match an existing key or be null.' },
  { title: 'SQL joins', body: 'An inner join returns only the rows that have a match in both tables. A left outer join keeps every row of the left table and fills the columns of the right table with nulls when there is no match. A cross join pairs every row of one table with every row of the other. Choosing the join condition carefully avoids accidental huge result sets.' },
  { title: 'Normalization', body: 'Normalization removes redundancy so that each fact is stored once. First normal form requires atomic column values. Second normal form removes attributes that depend on only part of a composite key. Third normal form removes attributes that depend on other non-key attributes. Redundant copies cause update anomalies, where changing one copy leaves another outdated.' },
  { title: 'Transactions and ACID', body: 'A transaction groups several operations into one logical unit. Atomicity means all of them happen or none do. Consistency means the database moves from one valid state to another. Isolation means concurrent transactions do not see each other half-finished work. Durability means a committed change survives a crash.' },
  { title: 'Concurrency control', body: 'Two-phase locking requires a transaction to acquire all its locks before releasing any, which guarantees serializable schedules. A shared lock allows reading by many transactions and an exclusive lock allows one writer. Locking can create a deadlock when two transactions wait for each other, so the system detects the cycle and aborts one of them.' },
  { title: 'Indexing with B-plus trees', body: 'An index lets the database find rows without scanning the whole table. A B-plus tree keeps keys sorted in a shallow, wide tree, so a lookup reads only a few nodes. All data pointers live in the leaf level, and the leaves are linked, which makes range queries efficient. Every extra index speeds up reads but slows down inserts and updates.' },
  { title: 'Query optimization', body: 'The optimizer turns a declarative query into an execution plan. It estimates the cost of alternative plans using statistics about table sizes and value distributions. Pushing selections down before joins reduces the number of rows that later steps must handle. Outdated statistics can make the optimizer choose a poor plan.' },
  { title: 'Recovery and logging', body: 'Write-ahead logging requires the log record describing a change to reach stable storage before the changed data page is written. After a crash the recovery procedure redoes committed work that was lost from memory and undoes the work of transactions that never committed. Periodic checkpoints limit how much of the log must be scanned.' },
  { title: 'NoSQL trade-offs', body: 'NoSQL systems relax parts of the relational model to scale out across many machines. A key-value store offers very fast lookups by key. A document store keeps nested records without a fixed schema. The CAP idea says that when a network partition occurs a system must choose between consistency and availability.' },
  { title: 'Replication and sharding', body: 'Replication keeps copies of the same data on several servers to survive failures and to spread read traffic. Sharding splits the data across servers so that each holds only a part, which spreads both reads and writes. A good shard key distributes rows evenly. Queries that need data from several shards are slower and harder to keep consistent.' },
]

/** Wraps text to a fixed width (Helvetica 11pt fits about 90 characters across a letter page). */
function wrap(text: string, width = 88): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    if ((line + ' ' + word).trim().length > width) {
      lines.push(line)
      line = word
    } else line = (line + ' ' + word).trim()
  }
  if (line) lines.push(line)
  return lines
}

const esc = (s: string) => s.replace(/[()\\]/g, '\\$&')

/** Minimal text-only PDF writer (ASCII), one sample page per PDF page. */
export function buildPdf(pages: SamplePage[]): Buffer {
  const objs: string[] = []
  objs[1] = '<< /Type /Catalog /Pages 2 0 R >>'
  objs[2] = `<< /Type /Pages /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] /Count ${pages.length} >>`
  objs[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  pages.forEach((p, i) => {
    const pageId = 4 + i * 2
    const body = wrap(p.body).map((l) => `(${esc(l)}) Tj T*`).join(' ')
    const stream = `BT /F1 16 Tf 72 720 Td (${esc(p.title)}) Tj ET BT /F1 11 Tf 72 690 Td 16 TL ${body} ET BT /F1 9 Tf 72 40 Td (Page ${i + 1}) Tj ET`
    objs[pageId] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${pageId + 1} 0 R >>`
    objs[pageId + 1] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`
  })
  let out = '%PDF-1.4\n'
  const offsets: number[] = []
  for (let i = 1; i < objs.length; i++) {
    offsets[i] = out.length
    out += `${i} 0 obj\n${objs[i]}\nendobj\n`
  }
  const xref = out.length
  out += `xref\n0 ${objs.length}\n0000000000 65535 f \n`
  for (let i = 1; i < objs.length; i++) out += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`
  out += `trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Buffer.from(out, 'latin1')
}

export const asPlainText = (pages: SamplePage[]) => pages.map((p) => `${p.title}\n${p.body}`).join('\n\n')
