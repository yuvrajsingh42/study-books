/* Exam-style questions for lesson 1.34. "calc" and "is" let tests/cases.js recompute every numeric option. */
CSQ.addQuestions([
{ id: '1.34.1', stem: 'What is a page fault?', options: [
  { t: 'The page a program needs is not in main memory (RAM).', ok: true, why: 'A page fault only means "not here, bring it from the disk". It is a normal event.' },
  { t: 'A page on the disk is damaged.', why: 'The word "fault" sounds like damage. But nothing is broken in a page fault. The page is fine, it is just not in RAM.' },
  { t: 'The program has a mistake in its code.', why: '"Fault" is often used for mistakes. But a correct program also causes page faults, because its pages are loaded only when needed.' },
  { t: 'The disk has no space left.', why: 'Space is part of this story, so this feels close. But the shortage is in RAM frames, not on the disk.' } ],
  twin: { id: '1.34.1b', stem: 'A page fault happens and one frame is empty. What does the operating system do?', options: [
    { t: 'It loads the page into the empty frame and removes nothing.', ok: true, why: 'There is free space, so no victim is needed.' },
    { t: 'It removes the oldest page first.', why: 'That is FIFO, and FIFO is needed only when all frames are full. Here one frame is empty.' },
    { t: 'It stops the program for good.', why: 'The program does pause for a moment. But it continues as soon as the page arrives.' },
    { t: 'It loads the page but does not count a fault.', why: 'It feels free because nobody leaves. But the page came from the disk, so it is counted as a fault.' } ] } },

{ id: '1.34.2', stem: 'All frames are full. Which method removes the page that has not been used for the longest time?', options: [
  { t: 'LRU', ok: true, why: 'LRU means Least Recently Used. It looks back at the last use of every page.' },
  { t: 'FIFO', why: 'Both talk about "old" pages. But FIFO looks at when a page arrived, not when it was last used.' },
  { t: 'Optimal', why: 'Optimal also uses the time of use. But it looks at the next use in the future, not the last use in the past.' },
  { t: 'LFU', why: 'The names look alike. LFU means Least Frequently Used: it counts how many times a page was used.' } ],
  twin: { id: '1.34.2b', stem: 'All frames are full. Which method removes the page that was loaded into memory first, even if it was used just now?', options: [
    { t: 'FIFO', ok: true, why: 'First In, First Out. Only the arrival time matters.' },
    { t: 'LRU', why: 'LRU also likes to remove "old" pages. But a page used just now is safe under LRU.' },
    { t: 'Optimal', why: 'Optimal ignores the arrival time. It removes the page needed furthest in the future.' },
    { t: 'LFU', why: 'LFU counts how many times each page was used. It does not look at arrival time.' } ] } },

{ id: '1.34.3', calc: { refs: '4 3 2 3 5 3 5 1 3 1 2 3', n: 3 }, stem: 'Requests: 4 3 2 3 5 3 5 1 3 1 2 3. There are 3 frames, all empty at the start. How many page faults does FIFO give?', options: [
  { t: '7', is: ['FIFO', 'faults'], ok: true, why: 'Pages 4, 3 and 2 fill the frames (3 faults). Then 5, 1, 3 and 2 also fault. Total 7.' },
  { t: '6', is: ['LRU', 'faults'], why: '6 is the LRU answer. Under FIFO, using page 3 again does not protect it, so it leaves and costs one more fault.' },
  { t: '5', is: ['OPT', 'faults'], why: '5 is the Optimal answer. FIFO cannot see the future, so it does worse here.' },
  { t: '4', is: ['FIFO', 'replacements'], why: '4 is the number of replacements. The first 3 faults filled empty frames, and they also count as faults.' } ],
  twin: { id: '1.34.3b', calc: { refs: '6 2 3 2 1 2 4 2 4 3 4 6', n: 3 }, stem: 'Requests: 6 2 3 2 1 2 4 2 4 3 4 6. There are 3 frames, all empty at the start. How many page faults does LRU give?', options: [
    { t: '7', is: ['LRU', 'faults'], ok: true, why: 'Pages 6, 2 and 3 fill the frames (3 faults). Then 1, 4, 3 and 6 also fault. Total 7.' },
    { t: '8', is: ['FIFO', 'faults'], why: '8 is the FIFO answer. LRU keeps page 2 because it is used again and again, and that saves one fault.' },
    { t: '6', is: ['OPT', 'faults'], why: '6 is the Optimal answer. LRU only looks back, so here it does slightly worse.' },
    { t: '4', is: ['LRU', 'replacements'], why: '4 is the number of replacements. The first 3 loads into empty frames are faults too.' } ] } },

{ id: '1.34.4', trap: 'NOT', stem: 'Which statement about the Optimal method is NOT correct?', options: [
  { t: 'A normal operating system can use it easily, because it needs only past requests.', ok: true, why: 'This statement is false, so it is the answer. Optimal needs the future requests, and a normal operating system does not know them.' },
  { t: 'No other method gives fewer faults for the same requests and frames.', why: 'This statement is true. If you picked it, you may have been looking for a correct statement. The question asks for the wrong one.' },
  { t: 'It removes the page whose next use is furthest away.', why: 'This statement is true: it is the rule of Optimal. The question asks for the wrong statement.' },
  { t: 'It is used as a yardstick to judge other methods.', why: 'This statement is true. We compare FIFO and LRU with the best possible number. The question asks for the wrong statement.' } ],
  twin: { id: '1.34.4b', trap: 'NOT', stem: 'Which statement about LRU is NOT correct?', options: [
    { t: 'It removes the page that was used the fewest times.', ok: true, why: 'This statement is false, so it is the answer. "Fewest times" is LFU. LRU asks "when was it last used?", not "how many times?".' },
    { t: 'It looks at past use to guess future use.', why: 'This statement is true: that is the idea behind LRU. The question asks for the wrong statement.' },
    { t: 'It needs extra work to remember when each page was used.', why: 'This statement is true. Every use must be recorded, so LRU costs more than FIFO. The question asks for the wrong statement.' },
    { t: 'A page hit can change which page will leave next.', why: 'This statement is true. A hit makes a page "recent" again. The question asks for the wrong statement.' } ] } },

{ id: '1.34.5', trap: 'replacements', calc: { refs: '7 6 7 4 6 2 1 6 5 3 7 6 7 3', n: 4 }, passage: 'The cooperative bank\u2019s server gives a report program *4 frames*, all empty. The program asks for pages in this order: *7 6 7 4 6 2 1 6 5 3 7 6 7 3*. The server uses *LRU*.', stem: 'How many page replacements take place?', options: [
  { t: '4', is: ['LRU', 'replacements'], ok: true, why: 'There are 8 faults. The first 4 only fill empty frames. So 8 \u2212 4 = 4 pages had to be replaced.' },
  { t: '8', is: ['LRU', 'faults'], why: '8 is the number of faults. Your table is probably right, but the first 4 faults removed nobody.' },
  { t: '6', is: ['LRU', 'hits'], why: '6 is the number of hits. At a hit nothing moves, so nothing is replaced.' },
  { t: '5', is: ['FIFO', 'replacements'], why: '5 is the FIFO answer. The passage says LRU, so a page that was used recently must stay.' } ],
  twin: { id: '1.34.5b', trap: 'hits', calc: { refs: '6 3 5 6 2 1 6 5 3 5 2 6 4 5', n: 3 }, passage: 'A test program is given *3 frames*, all empty. It asks for pages in this order: *6 3 5 6 2 1 6 5 3 5 2 6 4 5*. The tester uses the *Optimal* method.', stem: 'How many page hits are there?', options: [
    { t: '6', is: ['OPT', 'hits'], ok: true, why: 'There are 14 requests and 8 faults. So 14 \u2212 8 = 6 hits.' },
    { t: '8', is: ['OPT', 'faults'], why: '8 is the number of faults. It is the number we usually count, so this slip is common. The question asks for hits.' },
    { t: '3', is: ['LRU', 'hits'], why: '3 is the LRU answer. The passage says Optimal, so look right, not left.' },
    { t: '2', is: ['FIFO', 'hits'], why: '2 is the FIFO answer. The passage says Optimal, so arrival time does not matter.' } ] } },

/* Extra practice: important topic */
{ id: '1.34.6', victim: { refs: '4 2 7 4 2 3', n: 3 }, stem: 'Three frames are empty. Requests come in this order: 4 2 7 4 2 3. When page 3 arrives, which page does LRU remove?', options: [
  { t: 'Page 7', is: 'LRU', ok: true, why: 'Look left from the 3. Page 2 was used just now, page 4 just before it, and page 7 the longest ago.' },
  { t: 'Page 4', is: 'FIFO', why: 'Page 4 arrived first, so FIFO would remove it. But it was used again at request 4, so LRU keeps it.' },
  { t: 'Page 2', why: 'Page 2 is the last one before the 3, so the eye stops there. But that makes it the most recently used page, the safest one.' },
  { t: 'No page, because a frame is empty', why: 'Always worth checking. But pages 4, 2 and 7 have filled all three frames.' } ],
  twin: { id: '1.34.6b', victim: { refs: '8 5 6 8 5 1', n: 3 }, stem: 'Three frames are empty. Requests come in this order: 8 5 6 8 5 1. When page 1 arrives, which page does FIFO remove?', options: [
    { t: 'Page 8', is: 'FIFO', ok: true, why: 'Page 8 was loaded first. Its second use is a hit, and a hit does not change the arrival order.' },
    { t: 'Page 6', is: 'LRU', why: 'Page 6 has the oldest last use, so LRU would remove it. FIFO looks only at arrival.' },
    { t: 'Page 5', why: 'Page 5 arrived second, so it will be the next to go. Page 8 arrived before it.' },
    { t: 'No page, because a frame is empty', why: 'Always worth checking. But pages 8, 5 and 6 have filled all three frames.' } ] } },

{ id: '1.34.7', eat: [100, 5e6, 1 / 2000], stem: 'A memory access without a fault takes 100 ns. An access with a page fault takes 5 ms in total. One access in every 2,000 causes a fault. What is the effective access time, to the nearest 0.1 microsecond?', options: [
  { t: '2.6 microseconds', v: 2600, ok: true, why: '(1999/2000) \u00d7 100 ns + (1/2000) \u00d7 5,000,000 ns = 99.95 + 2,500 = 2,599.95 ns. That is about 2.6 microseconds.' },
  { t: '2.5 microseconds', v: 2500, why: 'You counted only the fault part, 2,500 ns. The accesses without a fault add about 100 ns more.' },
  { t: '0.1 microseconds', v: 100, why: 'This is the time without a fault. Faults are rare, but each one is so slow that it changes the average.' },
  { t: '5.1 microseconds', v: 5100, why: 'This comes from a fault rate of 1 in 1,000. Read the rate again: it is 1 in 2,000.' } ],
  twin: { id: '1.34.7b', eat: [200, 8e6, 1 / 4000], stem: 'A memory access without a fault takes 200 ns. An access with a page fault takes 8 ms in total. One access in every 4,000 causes a fault. What is the effective access time, to the nearest 0.1 microsecond?', options: [
    { t: '2.2 microseconds', v: 2200, ok: true, why: '(3999/4000) \u00d7 200 ns + (1/4000) \u00d7 8,000,000 ns = 199.95 + 2,000 = 2,199.95 ns. That is about 2.2 microseconds.' },
    { t: '2.0 microseconds', v: 2000, why: 'This is only the fault part. The accesses without a fault add about 200 ns more.' },
    { t: '0.2 microseconds', v: 200, why: 'This is the time without a fault. The rare faults must be added to the average.' },
    { t: '4.2 microseconds', v: 4200, why: 'This comes from a fault rate of 1 in 2,000. Read the rate again: it is 1 in 4,000.' } ] } },

{ id: '1.34.8', stem: 'A page fault happens and no frame is empty. The page chosen to leave was changed after it was loaded. How many page transfers between RAM and disk are needed?', options: [
  { t: 'Two: write the old page to the disk, then read the new page', ok: true, why: 'The copy on the disk is out of date, so the changed page must be written back first. Then the new page is read.' },
  { t: 'One: only read the new page', why: 'This is right for a page that was not changed. Here the page was changed, so its new data would be lost.' },
  { t: 'One: only write the old page', why: 'Writing back is needed. But the program is still waiting for its new page, so a read is needed too.' },
  { t: 'None: only the page table changes', why: 'The page table does change. But the data itself must also move between RAM and disk.' } ],
  twin: { id: '1.34.8b', stem: 'What does the modify bit (dirty bit) of a page tell the operating system?', options: [
    { t: 'The page was changed after it was loaded into memory', ok: true, why: 'If the bit is 1, the page must be written back before it is removed. If it is 0, the write can be skipped.' },
    { t: 'The page was read or written recently', why: 'That is the reference bit. The two bits sit side by side, so they are easy to mix up.' },
    { t: 'The page is in main memory now', why: 'That is the valid bit. It is also stored in the page table.' },
    { t: 'The page contains damaged data', why: '"Dirty" sounds like "bad". Here it only means "changed since loading".' } ] } },

{ id: '1.34.9', stem: 'Match the method with what it looks at. Methods: P = FIFO, Q = LRU, R = Optimal. Clues: 1 = next use, 2 = time of arrival, 3 = last use.', options: [
  { t: 'P-2, Q-3, R-1', ok: true, why: 'FIFO looks at arrival, LRU looks back at the last use, and Optimal looks ahead to the next use.' },
  { t: 'P-3, Q-2, R-1', why: 'Optimal is right. But FIFO and LRU are swapped: "first in" is about arrival.' },
  { t: 'P-2, Q-1, R-3', why: 'FIFO is right. But LRU cannot see the future. "Recently" always means the past.' },
  { t: 'P-1, Q-3, R-2', why: 'LRU is right. But FIFO never looks at the future, only at arrival.' } ],
  twin: { id: '1.34.9b', stem: 'Match the term with its meaning. Terms: P = frame, Q = page, R = victim. Meanings: 1 = the page chosen to leave, 2 = a fixed-size piece of a program, 3 = a slot of the same size in RAM.', options: [
    { t: 'P-3, Q-2, R-1', ok: true, why: 'A frame is the empty tray, a page is the file placed in it, and the victim is the file sent back.' },
    { t: 'P-2, Q-3, R-1', why: 'Page and frame have the same size, so they are easy to swap. The page belongs to the program, the frame belongs to RAM.' },
    { t: 'P-3, Q-1, R-2', why: 'Frame is right. But a page is any piece of the program. Only the one that must leave is the victim.' },
    { t: 'P-1, Q-2, R-3', why: 'Page is right. But the victim is a page that leaves, not a slot in RAM.' } ] } },

{ id: '1.34.10', passage: '*Assertion (A):* A general-purpose operating system does not use the Optimal method for its running programs.\u2002*Reason (R):* The Optimal method needs to know the future page requests.', stem: 'Choose the correct option.', options: [
  { t: 'A and R are both true, and R explains A.', ok: true, why: 'The future is unknown while programs run. That is exactly why Optimal is not used there.' },
  { t: 'A and R are both true, but R does not explain A.', why: 'You saw that both are true. Now join them with "because": "It is not used because it needs the future". That makes sense, so R explains A.' },
  { t: 'A is true, but R is false.', why: 'R is true. Optimal removes the page whose next use is furthest away, so it must know the future.' },
  { t: 'A is false, but R is true.', why: 'Optimal is the best on paper, so it seems natural to use it. But a running system cannot know the future requests.' } ],
  twin: { id: '1.34.10b', passage: '*Assertion (A):* Under FIFO, a page that is used very often can still be removed.\u2002*Reason (R):* FIFO looks only at the time when a page was loaded.', stem: 'Choose the correct option.', options: [
    { t: 'A and R are both true, and R explains A.', ok: true, why: 'FIFO does not notice hits. So even a busy page leaves when its turn comes.' },
    { t: 'A and R are both true, but R does not explain A.', why: 'Join them with "because": "A busy page can be removed because FIFO looks only at loading time". It makes sense, so R explains A.' },
    { t: 'A is true, but R is false.', why: 'R is true: "First In, First Out" is only about loading order.' },
    { t: 'A is false, but R is true.', why: 'It feels wrong to remove a busy page. But FIFO does exactly that, and this is its main weakness.' } ] } }
]);
