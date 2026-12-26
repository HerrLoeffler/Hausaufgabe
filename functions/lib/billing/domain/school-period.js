'use strict';
function effectiveSchoolPeriod(school,current,next,at){
 const ready=next&&current&&next.schoolId===school.id&&next.previousPeriodId===school.currentPeriodId
  &&next.startsAtMs===current.endsAtMs&&next.paymentStatus==='paid'
  &&Number.isSafeInteger(next.startsAtMs)&&Number.isSafeInteger(next.endsAtMs)&&next.startsAtMs<next.endsAtMs
  &&at>=next.startsAtMs&&at<next.endsAtMs;
 return ready?{period:next,id:school.nextPeriodId,promote:true}:{period:current,id:school.currentPeriodId,promote:false};
}
module.exports={effectiveSchoolPeriod};
