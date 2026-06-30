import { useDispatch, useSelector } from "@/redux";
import { userActions, userSelectors } from "@/redux/user.slice";
import { isAvailableAsync, hasAction, requestReview } from 'expo-store-review';
import { useCallback } from "react";

const days = 60;
const currentTime = new Date().getTime();
const displayInterval = days * 1000 * 60 * 60 * 24;
const canDeviceHandleReview = !!hasAction() && !!isAvailableAsync();

export const useReviewNudging = () => {
  const dispatch = useDispatch();
  const lastDisplayed = useSelector(userSelectors.selectReviewNudgingLastDisplayed);

  const hasIntervalPassed = lastDisplayed ? currentTime > lastDisplayed + displayInterval : true;
  const shouldNudge = hasIntervalPassed && canDeviceHandleReview;

  const handleReviewNudging = useCallback(() => {
    if (!shouldNudge) return;

    requestReview();
    
    dispatch(userActions.dismissReviewNudging());
  }, [shouldNudge, requestReview, dispatch]);

  return handleReviewNudging;
};