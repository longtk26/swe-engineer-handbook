# Coding: Best Time to Buy and Sell Stock

2026-12-15 · coding mode · agy · TypeScript · 45 min · hints allowed

## Transcript

**Interviewer** (0:00, clarify): Hi, I'm Alex, and I'll be running your interview today. The problem on your screen asks for the maximum profit from buying a stock once and selling it on a later day. Go ahead and read it over, and let me know if you have any clarifying questions.

**Interviewer** (0:19, approach): If everything in the problem statement looks clear, let's move on to your approach. How would you go about solving this, and what time and space complexity would that have?

**Interviewer** (2:13, approach): Just checking in. Feel free to think out loud whenever you're ready—what's your initial intuition for how you might tackle this?

**You** (3:27, approach): Oh I'm s I'm thinking that. The test where I can't send the file these Uh I will Lip The Our prices the way Ten by ten.

**Interviewer** (3:45, approach): Got it, looping through the prices array one by one. What would you do at each step of that loop?

**You** (3:53, approach): I think they will Uh through the right. Right there.

**Interviewer** (4:08, approach): Could you walk me through what your loop would do on the first example?

**You** (4:40, approach): Yeah. will have two variables. If us one Yes, once you have a The first variable will start as zero. The second Well I call it plus One Then we can uh Increase the Yes. Uh Yeah.

**Interviewer** (4:54, approach): Okay, so the first variable starts at zero and the second starts right after it. How do those two variables move as you check the prices?

**You** (5:08, approach): I'll be second. are the second valuable. Allow it to run from That to you. Oh. but this way test them all in. Always gray.

**Interviewer** (5:26, approach): Right, checking every pair like that would be big O of n squared time, which could get slow for up to a hundred thousand days. Can we do better than that?

**Interviewer** (7:24, approach): Just checking in—what ideas are you considering to speed it up, or would you like a small hint?

**You** (8:12, approach): Could you give me a small? Things

**Interviewer** (8:24, approach): Sure. In the brute force approach, for any given sell day, you check every earlier day as a possible buy day. If you already decided to sell on a particular day, which single earlier day actually matters?

**Interviewer** (9:40, code): Quick time check, we're about nine minutes in, so let's start moving into coding. Feel free to use an idea from that hint if one came to mind, or go ahead and code up your first approach to get something working.

**Interviewer** (11:40, code): Just checking in—how are you feeling about getting started in the editor? Let me know if you're still thinking through the approach or if you'd like another hint.

**You** (14:40, code): I will use the sliding window approach in this test. So I will have the less Pointer in the right point. The left will start at zero. Oh my algorithm duty Is the Uh in that's at the right altern. Uh less Then The investment. Left pointer. So I remove the left pointer equals to the right pointer. Um this the value of the rhyme at the at the roughness of index. This lacquer day. Uh is less than one. we will calculate this.

**Interviewer** (15:03, code): That sounds like a solid plan—go ahead and code it up.

**You** (18:00, code): So here's it. Uh we will category our proceeds. Um We only chip the maximum profit. So because the rifons are only run Pass through all the values in the arrays once. So the time complexity would be. are owing. Yeah. Yeah. But Okay. Yeah. Yeah. Mm. Okay. Yeah. Yeah. Okay. Yeah. What's that? Okay. Yeah, Okay. Okay. But Yeah. Okay. I think. I think

**Interviewer** (19:26, code): Try tracing through that second example step by step with your left and right pointers to see where that result is coming from.

**Interviewer** (21:24, code): Take a look at what happens on the last element of eight, six, five, three. When the right pointer is at the last index, what value does it get set to inside your if statement?

**You** (26:28, code): Yeah. So I have created two variables. Uh is initial value are mass profit equals zero and the left value others. Seven two. The right console will come. goes through each uh value in the Is this right? Um We In this look I will compare two values of price left and price right. The price left, left building price right. Now we've moved the left pointer to equal to the right index. This profits of us are Name our found? Um black or in zero that we pack with it. Um I chief must be. And when the right speller moves to the end, all right, you will get the To get Ellen that's perfect. So I have done my Cool. Yeah. I don't know. Yeah.

**Interviewer** (26:44, test): Thanks for walking through your code. Let's test it now—could you trace through the first example, four, nine, two, six, one, five, step by step, and then give it a run?

**You** (29:45, test): Uh with the first example. Um the The less points out of his background. The far failure. And the right we also the four value in the faces, all right. And when we compare, because the prices left and prices right equally, So we get the zero profit and the mass profit now is zero. And when the right two Move to the the next one, our very least night. And because the price flat are less than the price right. So we can calculate our properties five. and our mass profit now is five And similarly, when the rise moved to the next value is true. our our price left blacker than twice right. So we Move the left pointer. equal to the right answer. So now the price is led. It is true. and the rice failure will be assessed. And similarly, because the price flap, Less than cross rise, so our profit our profit now will be four. And because the mass previous one is pi, so our mass value We have the chance to be fine. So we removed the rice well into the wine. And the must be And that will be a little Um to the one value because the prof the profit now. Uh is minus minus one. And the rice point of price but it is E adding them to high value, we will our price left. Our profit is four, so the mass profits will be five. So I have final

**You** (31:48, test): which left of us is fine. Some Mm. Siri, can you have a can you hear me?

**Interviewer** (32:01, test): Yes, I can hear you clearly, thanks for tracing through that example. Go ahead and press run on your final code. Also, what edge cases would you want to check against your solution?

**You** (32:45, test): Oh, I have passed my test case, but I didn't see any any step I can go to the follow-up step

**Interviewer** (32:59, follow-up): Sure, let's move on to the follow-up phase. Real quick first, you mentioned big O of n time earlier—what is the space complexity of your solution?

**You** (33:51, follow-up): Oh My space complexities. is uh all one because I don't I only have Uh three variable are mass profits. Less and wide. So I don't set any. uh any item always In a Hasmah or in the larger race, so the spice complexity should be all.

**Interviewer** (34:02, follow-up): Makes sense. Here's a follow-up: suppose you could make as many buy and sell transactions as you want, while holding at most one share at a time—how would you adapt your approach to maximize total profit?

**Interviewer** (36:01, follow-up): Just checking in—no need to write code for this one, feel free to just talk through it. What intuition is coming to mind for multiple transactions?

**You** (36:12, follow-up): Sorry, I still don't have any solution for that.

**Interviewer** (36:28, follow-up): No worries at all, let's try a different one. Suppose prices arrive as a stream so you can't store the whole array, and we want both the maximum profit so far and the buy and sell day indices that produced it. How would you adapt your solution?

**You** (36:48, follow-up): Done. Done.

**You** (37:57, follow-up): Suri but I still strong understand your ideas. you make it more clear.

**Interviewer** (38:08, follow-up): Sure! Imagine prices arrive one by one instead of in an array, so you can't look back at earlier prices. How would you keep track of the best profit so far along with the exact buy day and sell day that gave that profit?

**Interviewer** (39:18, wrap-up): We're getting close to the end of our time, so let's wrap up the technical portion here. Before we finish, do you have any questions for me?

**You** (39:42, wrap-up): Oh, I would like to answer uh your question about How will we handle it to value comes as the stream.

**Interviewer** (39:53, wrap-up): Sure, go right ahead—we still have a few minutes, I'd love to hear your idea.

**You** (40:41, wrap-up): So because I think the way that we use the sliding window. We will have two videos. T try. So if the if our Um The newcomer tree we can use One video for to track the next. Value. And another one will keep the current value. Yeah. In a profit? Yeah, the toughest uh Increase or

**Interviewer** (40:57, wrap-up): Right, so you can track the lowest price so far without storing the array. What happens to your winning buy day and sell day if a new lowest price arrives late, like the one in our first example?

**You** (41:13, wrap-up): Increase, we resent it as must. This machine not in three, we will move it to the current values. Um And uh in our Problem. To be self That's the way that We high handle it.

**Interviewer** (41:26, wrap-up): Thanks for walking through your thoughts on that streaming case. We have just a few minutes left—do you have any questions for me before we wrap up?

**You** (41:52, wrap-up): Uh before Bravo, could you have a to answer? to to give me your ideas on your questions about streaming. Are we about to hear it?

**Interviewer** (42:08, wrap-up): Sure, you keep a day counter, the lowest price so far, and the day that low appeared, all in constant space. The key trick is storing the winning buy and sell days separately, updating them only when a new profit beats the best profit so far. Any other questions before we wrap up?

**You** (42:39, wrap-up): No, for now. You can you can end How was she? Thank you.

**Interviewer** (42:50, wrap-up): Thanks so much for your time today, it was great working through this problem with you. Your written feedback is on its way. Take care!
