// 配置dayjs，确保所有必要的方法都已添加
import dayjs from 'dayjs';
import isBetween from 'dayjs/plugin/isBetween';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import relativeTime from 'dayjs/plugin/relativeTime';

// 扩展 dayjs 插件
dayjs.extend(isBetween);
dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);
dayjs.extend(relativeTime);

// 为了确保weekday方法可用，我们可以添加polyfill
if (!dayjs.prototype.weekday) {
  dayjs.prototype.weekday = function(day) {
    if (day === undefined) {
      return this.day();
    }
    return this.day(day);
  };
}

// 确保getWeekDay方法也可用
if (!dayjs.prototype.getWeekDay) {
  dayjs.prototype.getWeekDay = function() {
    return this.day();
  };
}

// 确保localeData方法可用
if (!dayjs.prototype.localeData) {
  dayjs.prototype.localeData = function() {
    return {
      firstDayOfWeek: () => 0, // 0表示星期日
      weekdays: () => ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
      weekdaysShort: () => ['日', '一', '二', '三', '四', '五', '六'],
      weekdaysMin: () => ['日', '一', '二', '三', '四', '五', '六'],
      months: () => ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'],
      monthsShort: () => ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
      meridiem: () => (hour, minute, isLowercase) => {
        if (hour < 12) return '上午';
        return '下午';
      }
    };
  };
}

// 确保全局可用
global.dayjs = dayjs;

export default dayjs;